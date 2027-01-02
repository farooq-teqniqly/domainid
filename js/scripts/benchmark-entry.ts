// Reads the results of any language from standard input and prints the entry for
// docs/benchmarks.md. Run by `npm run bench`.
import {
  type BenchmarkedOperation,
  type BenchmarkResults,
  readBenchmarkResults,
} from "./benchmark-format.ts";

function formatNumber(value: number, decimals: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function toRow(operation: BenchmarkedOperation): string {
  const cells = [
    operation.name,
    formatNumber(operation.operationsPerSecond, 0),
    formatNumber(operation.meanNanoseconds, 1),
    formatNumber(operation.p99Nanoseconds, 1),
    `±${formatNumber(operation.marginOfErrorPercent, 2)}%`,
  ];
  return `| ${cells.join(" | ")} |`;
}

function toEntry(results: BenchmarkResults): string {
  return [
    `### ${results.version}`,
    "",
    `- Commit: \`${results.commit}\``,
    `- Date: ${results.date}`,
    `- Runner: ${results.runner}`,
    `- CPU: ${results.cpu}`,
    `- Runtime: ${results.runtime}`,
    "",
    "| Operation | Operations per second | Mean (ns) | p99 (ns) | Margin of error |",
    "| --- | ---: | ---: | ---: | ---: |",
    ...results.operations.map(toRow),
  ].join("\n");
}

console.log(toEntry(await readBenchmarkResults()));
