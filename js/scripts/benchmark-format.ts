// The benchmark results that every language's benchmarks produce. Nothing here may be specific to
// one language.
import { json } from "node:stream/consumers";

/** One benchmarked operation. */
export interface BenchmarkedOperation {
  name: string;
  operationsPerSecond: number;
  meanNanoseconds: number;
  p99Nanoseconds: number;
  marginOfErrorPercent: number;
}

/** The results of one benchmark run of one library. */
export interface BenchmarkResults {
  language: string;
  version: string;
  /** The full commit hash, or a statement that the code measured may not be committed. */
  commit: string;
  /** The UTC date of the run, as `YYYY-MM-DD`. */
  date: string;
  runner: string;
  cpu: string;
  /** The name and version of what ran the library, such as `Node.js 22.24.0`. */
  runtime: string;
  operations: BenchmarkedOperation[];
}

/** Reads results, as JSON, from standard input. */
export async function readBenchmarkResults(): Promise<BenchmarkResults> {
  return (await json(process.stdin)) as BenchmarkResults;
}

/**
 * Prints a message to standard error and ends the process with exit code 1.
 *
 * @param message - What went wrong.
 */
export function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
