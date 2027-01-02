// Converts the JSON report of `vitest bench` to the results format that all languages share, and
// prints it. Run by `npm run bench`.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { cpus, release, type } from "node:os";

import { type BenchmarkedOperation, type BenchmarkResults, fail } from "./benchmark-format.ts";

const NANOSECONDS_PER_MILLISECOND = 1e6;
const NANOSECONDS_PER_SECOND = 1e9;

// The parts of the report used here. Its times are in milliseconds.
interface VitestReport {
  startTime: number;
  testResults: { assertionResults: { benchmarks?: { tasks: VitestTask[] }[] }[] }[];
}

interface VitestTask {
  name: string;
  latency: { mean: number; p99: number; rme: number };
}

function requireReportPath(path: string | undefined): asserts path is string {
  if (!path) {
    fail("Usage: node scripts/benchmark-results.ts <vitest-report>");
  }
}

function requireBenchmarks(tasks: VitestTask[]): void {
  if (tasks.length === 0) {
    fail("The Vitest report has no benchmarks.");
  }
}

function tasksIn(report: VitestReport): VitestTask[] {
  return report.testResults
    .flatMap(({ assertionResults }) => assertionResults)
    .flatMap(({ benchmarks = [] }) => benchmarks)
    .flatMap(({ tasks }) => tasks);
}

function toOperation({ name, latency }: VitestTask): BenchmarkedOperation {
  const meanNanoseconds = latency.mean * NANOSECONDS_PER_MILLISECOND;
  return {
    name,
    // Not Vitest's own rate, which averages the rate of each call and so overstates throughput.
    operationsPerSecond: NANOSECONDS_PER_SECOND / meanNanoseconds,
    meanNanoseconds,
    p99Nanoseconds: latency.p99 * NANOSECONDS_PER_MILLISECOND,
    marginOfErrorPercent: latency.rme,
  };
}

function readVersion(): string {
  return JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
}

function readCommit(): string {
  return execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: import.meta.dirname,
    encoding: "utf8",
  }).trim();
}

function describeRunner(): string {
  // GitHub sets these on its own runners.
  const { ImageOS: image, ImageVersion: imageVersion } = process.env;
  return image ? `GitHub Actions ${image} ${imageVersion}` : `Local ${type()} ${release()}`;
}

const reportPath = process.argv[2];
requireReportPath(reportPath);
const report: VitestReport = JSON.parse(readFileSync(reportPath, "utf8"));
const tasks = tasksIn(report);
requireBenchmarks(tasks);

const results: BenchmarkResults = {
  language: "JavaScript",
  version: readVersion(),
  commit: readCommit(),
  date: new Date(report.startTime).toISOString().slice(0, "YYYY-MM-DD".length),
  runner: describeRunner(),
  cpu: cpus()[0]?.model.trim() ?? "Unknown",
  runtime: `Node.js ${process.versions.node}`,
  operations: tasks.map(toOperation),
};
console.log(JSON.stringify(results, null, 2));
