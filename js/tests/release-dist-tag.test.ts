import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = fileURLToPath(new URL("../scripts/release-dist-tag.ts", import.meta.url));

describe("release-dist-tag", () => {
  // A package of its own, so that the cases do not depend on the version of this one.
  let packageRoot: string;

  beforeEach(() => {
    packageRoot = mkdtempSync(join(tmpdir(), "domainid-release-"));
    mkdirSync(join(packageRoot, "scripts"));
    cpSync(script, join(packageRoot, "scripts/release-dist-tag.ts"));
  });

  afterEach(() => {
    rmSync(packageRoot, { recursive: true, force: true, maxRetries: 5 });
  });

  function run(version: string, ...args: string[]) {
    writeFileSync(
      join(packageRoot, "package.json"),
      JSON.stringify({ name: "example", version, type: "module" }),
    );
    return spawnSync(process.execPath, ["scripts/release-dist-tag.ts", ...args], {
      cwd: packageRoot,
      encoding: "utf8",
    });
  }

  it.each([
    ["StableVersion_PrintsLatest", { version: "0.1.0", tag: "js/v0.1.0", distTag: "latest" }],
    [
      "PrereleaseVersion_PrintsNext",
      { version: "0.2.0-beta.1", tag: "js/v0.2.0-beta.1", distTag: "next" },
    ],
    [
      "HyphenInBuildMetadata_PrintsLatest",
      { version: "0.1.0+build-1", tag: "js/v0.1.0+build-1", distTag: "latest" },
    ],
  ])("%s", (_name, { version, tag, distTag }) => {
    // Act
    const result = run(version, tag);

    // Assert
    expect(result).toMatchObject({ status: 0, stdout: `${distTag}\n` });
  });

  it.each([
    ["OtherVersion_FailsNamingTagAndVersion", "js/v0.2.0"],
    ["PrereleaseOfVersion_FailsNamingTagAndVersion", "js/v0.1.0-beta.1"],
    ["OtherLanguage_FailsNamingTagAndVersion", "go/v0.1.0"],
    ["NoPrefix_FailsNamingTagAndVersion", "0.1.0"],
  ])("%s", (_name, tag) => {
    // Act
    const result = run("0.1.0", tag);

    // Assert
    expect(result).toMatchObject({ status: 1, stdout: "" });
    expect(result.stderr).toContain(
      `Tag "${tag}" does not match version 0.1.0 in package.json: expected "js/v0.1.0".`,
    );
  });

  it("NoTag_FailsWithUsage", () => {
    // Act
    const result = run("0.1.0");

    // Assert
    expect(result).toMatchObject({ status: 1, stdout: "" });
    expect(result.stderr).toContain("Usage: node scripts/release-dist-tag.ts <tag>");
  });
});
