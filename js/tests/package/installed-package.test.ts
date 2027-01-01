import { execFileSync, execSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import workerd from "workerd";

const packageRoot = fileURLToPath(new URL("../../", import.meta.url));
const consumerSource = fileURLToPath(new URL("consumer/", import.meta.url));
const tsc = join(packageRoot, "node_modules/typescript/bin/tsc");

const expectedResult = {
  id: expect.stringMatching(/^TASK-[0-9A-HJKMNP-TV-Z]{10}$/),
  parsed: "TASK-7K2QXM9PZT",
};

describe("Installed package", () => {
  // Outside the repo, so that nothing resolves from its node_modules or its own manifest.
  let consumer: string;

  beforeAll(() => {
    consumer = mkdtempSync(join(tmpdir(), "domainid-consumer-"));
    cpSync(consumerSource, consumer, { recursive: true });
    writeFileSync(join(consumer, "package.json"), '{ "private": true, "type": "module" }');

    execSync("npm run build", { cwd: packageRoot });
    const tarball = execSync(`npm pack --silent --pack-destination "${consumer}"`, {
      cwd: packageRoot,
      encoding: "utf8",
    }).trim();
    // Offline works because the package has no dependencies.
    execSync(`npm install --offline "./${tarball}"`, { cwd: consumer });
  }, 120_000);

  afterAll(() => {
    rmSync(consumer, { recursive: true, force: true, maxRetries: 5 });
  });

  it("Contents_AreBuiltCodeDeclarationsReadmeLicenseAndManifest", () => {
    // Arrange
    const installed = join(consumer, "node_modules/@farooq-teqniqly-us/domainid");

    // Act
    const files = readdirSync(installed, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map(({ parentPath, name }) => relative(installed, join(parentPath, name)))
      .map((path) => path.replaceAll(sep, "/"));

    // Assert
    expect(files.toSorted()).toEqual([
      "LICENSE",
      "README.md",
      "dist/body-format.d.ts",
      "dist/body-format.js",
      "dist/id-format.d.ts",
      "dist/id-format.js",
      "dist/index.d.ts",
      "dist/index.js",
      "dist/prefix.d.ts",
      "dist/prefix.js",
      "package.json",
    ]);
  });

  it("TypeScript_ResolvesDeclarations", { timeout: 60_000 }, () => {
    // Act / Assert
    expect(() =>
      execFileSync(process.execPath, [tsc, "--project", consumer], { encoding: "utf8" }),
    ).not.toThrow();
  });

  it("Node_GeneratesAndParses", { timeout: 60_000 }, () => {
    // Act
    const output = execFileSync(process.execPath, ["on-node.ts"], {
      cwd: consumer,
      encoding: "utf8",
    });

    // Assert
    const result = JSON.parse(output);
    expect(result).toMatchObject(expectedResult);
    expect(result.reparsed).toBe(result.id);
  });

  it("CloudflareWorkers_GeneratesAndParses", { timeout: 60_000 }, async () => {
    // Arrange
    await build({
      absWorkingDir: consumer,
      entryPoints: ["on-workers.ts"],
      outfile: "worker.js",
      bundle: true,
      format: "esm",
      conditions: ["workerd", "worker", "browser"],
    });

    // Act
    const output = execFileSync(workerd, ["test", "workerd.capnp"], {
      cwd: consumer,
      encoding: "utf8",
    });

    // Assert
    const result = JSON.parse(output);
    expect(result).toMatchObject(expectedResult);
    expect(result.reparsed).toBe(result.id);
  });
});
