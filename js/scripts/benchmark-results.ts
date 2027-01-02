// Reads the JSON report of `vitest bench` from standard input and prints it in the results format
// that all languages share. Run by `npm run bench`.
import { readFileSync } from "node:fs";
import { cpus, release, type } from "node:os";
import { json } from "node:stream/consumers";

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

// A local run measures whatever is in the working tree, so no commit would describe it.
function describeCommit(): string {
  return process.env.GITHUB_SHA || "local working tree";
}

function describeRunner(): string {
  // GitHub sets these on its own runners.
  const { ImageOS: image, ImageVersion: imageVersion } = process.env;
  return image ? `GitHub Actions ${image} ${imageVersion}` : `Local ${type()} ${release()}`;
}

const report = (await json(process.stdin)) as VitestReport;
const tasks = tasksIn(report);
requireBenchmarks(tasks);

const results: BenchmarkResults = {
  language: "JavaScript",
  version: readVersion(),
  commit: describeCommit(),
  date: new Date(report.startTime).toISOString().slice(0, "YYYY-MM-DD".length),
  runner: describeRunner(),
  cpu: cpus()[0]?.model.trim() ?? "Unknown",
  runtime: `Node.js ${process.versions.node}`,
  operations: tasks.map(toOperation),
};
console.log(JSON.stringify(results, null, 2));
