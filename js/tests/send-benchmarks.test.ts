import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = fileURLToPath(new URL("../scripts/send-benchmarks.ts", import.meta.url));

const results = {
  language: "Go",
  version: "1.2.3",
  commit: "0123456789abcdef0123456789abcdef01234567",
  date: "2027-01-02",
  runner: "GitHub Actions ubuntu24 20270101.1.0",
  cpu: "AMD EPYC 7763 64-Core Processor",
  runtime: "Go 1.27.0",
  operations: [
    {
      name: "Generate",
      operationsPerSecond: 500_000,
      meanNanoseconds: 2000,
      p99Nanoseconds: 5000,
      marginOfErrorPercent: 1.5,
    },
    {
      name: "Parse canonical",
      operationsPerSecond: 2_000_000,
      meanNanoseconds: 500,
      p99Nanoseconds: 1000,
      marginOfErrorPercent: 0.25,
    },
  ],
};

describe("send-benchmarks", { timeout: 30_000 }, () => {
  let folder: string;
  let resultsPath: string;
  let server: Server;
  let dsn: string;
  let status: number;
  let envelopes: string[];

  beforeEach(async () => {
    folder = mkdtempSync(join(tmpdir(), "domainid-benchmark-"));
    resultsPath = join(folder, "results.json");
    writeFileSync(resultsPath, JSON.stringify(results));

    status = 200;
    envelopes = [];
    server = createServer(async (request, response) => {
      envelopes.push(await text(request));
      response.writeHead(status).end("{}");
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    dsn = `http://key@127.0.0.1:${(server.address() as AddressInfo).port}/1`;
  });

  afterEach(() => {
    server.closeAllConnections();
    server.close();
    rmSync(folder, { recursive: true, force: true, maxRetries: 5 });
  });

  async function run(sentryDsn: string, ...args: string[]) {
    const child = spawn(process.execPath, [script, ...args], {
      env: { ...process.env, SENTRY_DSN: sentryDsn },
    });
    const [stderr, [exitCode]] = await Promise.all([text(child.stderr), once(child, "close")]);
    return { stderr, exitCode };
  }

  it("Results_SendsMeanAndP99OfEachOperation", async () => {
    // Act
    const { stderr, exitCode } = await run(dsn, resultsPath);

    // Assert
    expect({ stderr, exitCode }).toEqual({ stderr: "", exitCode: 0 });
    const metrics = sentMetrics(envelopes);
    expect(
      metrics.map(({ name, value, attributes }) => [attributes.operation.value, name, value]),
    ).toEqual([
      ["Generate", "benchmark.mean_nanoseconds", 2000],
      ["Generate", "benchmark.p99_nanoseconds", 5000],
      ["Parse canonical", "benchmark.mean_nanoseconds", 500],
      ["Parse canonical", "benchmark.p99_nanoseconds", 1000],
    ]);
    for (const metric of metrics) {
      expect(metric).toMatchObject({
        type: "gauge",
        unit: "nanosecond",
        attributes: {
          language: { value: "Go" },
          version: { value: "1.2.3" },
          commit: { value: results.commit },
          cpu: { value: results.cpu },
        },
      });
    }
  });

  it.each([400, 403, 413, 429, 500])("SentryResponds%i_Fails", async (code) => {
    // Arrange
    status = code;

    // Act
    const { stderr, exitCode } = await run(dsn, resultsPath);

    // Assert
    expect(exitCode).toBe(1);
    expect(stderr).toContain(`Sentry did not accept the results: status ${code}.`);
  });

  it("SentryUnreachable_Fails", async () => {
    // Arrange
    server.close();
    await once(server, "close");

    // Act
    const { stderr, exitCode } = await run(dsn, resultsPath);

    // Assert
    expect(exitCode).toBe(1);
    expect(stderr).toContain("Sentry did not accept the results: ");
  });

  it("InvalidDsn_Fails", async () => {
    // Act
    const { stderr, exitCode } = await run("not-a-dsn", resultsPath);

    // Assert
    expect(exitCode).toBe(1);
    expect(stderr).toContain("Nothing was sent to Sentry. Check SENTRY_DSN.");
  });

  it("NoDsn_Fails", async () => {
    // Act
    const { stderr, exitCode } = await run("", resultsPath);

    // Assert
    expect(exitCode).toBe(1);
    expect(stderr).toContain("SENTRY_DSN is not set.");
  });

  it("NoResultsPath_FailsWithUsage", async () => {
    // Act
    const { stderr, exitCode } = await run(dsn);

    // Assert
    expect(exitCode).toBe(1);
    expect(stderr).toContain("Usage: node scripts/send-benchmarks.ts <results>");
  });
});

interface SentMetric {
  name: string;
  value: number;
  attributes: { operation: { value: string } };
}

// An envelope is a header line, then a header line and a payload line for each item.
function sentMetrics(envelopes: string[]): SentMetric[] {
  return envelopes.flatMap((envelope) => {
    const [, ...lines] = envelope.trim().split("\n");
    return lines.flatMap((line, index) =>
      JSON.parse(line).type === "trace_metric" ? JSON.parse(lines[index + 1] ?? "").items : [],
    );
  });
}
