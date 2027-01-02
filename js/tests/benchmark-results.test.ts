import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const script = fileURLToPath(new URL("../scripts/benchmark-results.ts", import.meta.url));
const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

describe("benchmark-results", () => {
  function run(report: unknown, env: NodeJS.ProcessEnv = {}) {
    return spawnSync(process.execPath, [script], {
      input: JSON.stringify(report),
      encoding: "utf8",
      env: { ...process.env, ...env },
    });
  }

  function reportWith(...benchmarks: { name: string; latency: object }[]) {
    return {
      startTime: Date.UTC(2027, 0, 2, 23, 59),
      testResults: [
        {
          assertionResults: benchmarks.map(({ name, latency }) => ({
            benchmarks: [{ name, tasks: [{ name, latency }] }],
          })),
        },
      ],
    };
  }

  it("VitestReport_ConvertsMillisecondsToNanosecondsInReportOrder", () => {
    // Arrange
    const report = reportWith(
      { name: "Generate", latency: { mean: 0.002, p99: 0.005, rme: 1.5 } },
      { name: "Parse canonical", latency: { mean: 0.0005, p99: 0.001, rme: 0.25 } },
    );

    // Act
    const result = run(report);

    // Assert
    expect(result).toMatchObject({ status: 0, stderr: "" });
    expect(JSON.parse(result.stdout).operations).toEqual([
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
    ]);
  });

  it("VitestReport_DescribesTheRun", () => {
    // Arrange
    const report = reportWith({ name: "Generate", latency: { mean: 1, p99: 1, rme: 1 } });

    // Act
    const result = run(report, {
      GITHUB_SHA: "0123456789abcdef0123456789abcdef01234567",
      ImageOS: "ubuntu24",
      ImageVersion: "20270101.1.0",
    });

    // Assert
    expect(JSON.parse(result.stdout)).toMatchObject({
      language: "JavaScript",
      version: manifest.version,
      commit: "0123456789abcdef0123456789abcdef01234567",
      date: "2027-01-02",
      runner: "GitHub Actions ubuntu24 20270101.1.0",
      cpu: expect.stringMatching(/\S/),
      runtime: `Node.js ${process.versions.node}`,
    });
  });

  it("OutsideGitHubActions_NamesNoCommitAndLocalRunner", () => {
    // Arrange
    const report = reportWith({ name: "Generate", latency: { mean: 1, p99: 1, rme: 1 } });

    // Act
    const result = run(report, { GITHUB_SHA: "", ImageOS: "", ImageVersion: "" });

    // Assert
    expect(JSON.parse(result.stdout)).toMatchObject({
      commit: "local working tree",
      runner: expect.stringMatching(/^Local /),
    });
  });

  it("NoBenchmarks_Fails", () => {
    // Act
    const result = run(reportWith());

    // Assert
    expect(result).toMatchObject({ status: 1, stdout: "" });
    expect(result.stderr).toContain("The Vitest report has no benchmarks.");
  });
});
