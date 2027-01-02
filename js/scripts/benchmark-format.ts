// The benchmark results that every language's benchmarks produce. Nothing here may be specific to
// one language.
import { readFileSync } from "node:fs";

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
  commit: string;
  /** The UTC date of the run, as `YYYY-MM-DD`. */
  date: string;
  runner: string;
  cpu: string;
  /** The name and version of what ran the library, such as `Node.js 22.24.0`. */
  runtime: string;
  operations: BenchmarkedOperation[];
}

/**
 * Reads a results file.
 *
 * @param path - The path of a JSON file that holds `BenchmarkResults`.
 */
export function readBenchmarkResults(path: string): BenchmarkResults {
  return JSON.parse(readFileSync(path, "utf8"));
}

/**
 * Ends the process with a usage message if a command-line argument is missing.
 *
 * @param argument - The argument.
 * @param usage - How to run the script.
 */
export function requireArgument(
  argument: string | undefined,
  usage: string,
): asserts argument is string {
  if (!argument) {
    fail(`Usage: ${usage}`);
  }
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
