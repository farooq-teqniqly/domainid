// Checks that a release tag matches the version in package.json, then prints the npm dist-tag to
// publish that version under. Run by .github/workflows/publish-js.yaml.
import { readFileSync } from "node:fs";

function readManifestVersion(): string {
  const manifest = readFileSync(new URL("../package.json", import.meta.url), "utf8");
  return JSON.parse(manifest).version;
}

function requireTagArgument(tag: string | undefined): asserts tag is string {
  if (!tag) {
    fail("Usage: node scripts/release-dist-tag.ts <tag>");
  }
}

function requireMatchingTag(tag: string, version: string): void {
  const expected = `js/v${version}`;
  if (tag !== expected) {
    fail(`Tag "${tag}" does not match version ${version} in package.json: expected "${expected}".`);
  }
}

function distTagFor(version: string): string {
  // Build metadata, the part after a plus sign, can also contain a hyphen.
  const [withoutBuildMetadata = ""] = version.split("+");
  return withoutBuildMetadata.includes("-") ? "next" : "latest";
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const tag = process.argv[2];
const version = readManifestVersion();
requireTagArgument(tag);
requireMatchingTag(tag, version);
console.log(distTagFor(version));
