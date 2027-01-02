import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const script = fileURLToPath(new URL("../scripts/benchmark-entry.ts", import.meta.url));

describe("benchmark-entry", () => {
  it("Results_PrintsMarkdownEntry", () => {
    // Arrange
    const input = JSON.stringify({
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
          operationsPerSecond: 1234567.89,
          meanNanoseconds: 810.04,
          p99Nanoseconds: 1502.96,
          marginOfErrorPercent: 0.456,
        },
        {
          name: "Reject very long",
          operationsPerSecond: 25_000_000,
          meanNanoseconds: 40,
          p99Nanoseconds: 90,
          marginOfErrorPercent: 2,
        },
      ],
    });

    // Act
    const result = spawnSync(process.execPath, [script], { input, encoding: "utf8" });

    // Assert
    expect(result).toMatchObject({ status: 0, stderr: "" });
    expect(result.stdout).toBe(`### 1.2.3

- Commit: \`0123456789abcdef0123456789abcdef01234567\`
- Date: 2027-01-02
- Runner: GitHub Actions ubuntu24 20270101.1.0
- CPU: AMD EPYC 7763 64-Core Processor
- Runtime: Go 1.27.0

| Operation | Operations per second | Mean (ns) | p99 (ns) | Margin of error |
| --- | ---: | ---: | ---: | ---: |
| Generate | 1,234,568 | 810.0 | 1,503.0 | ±0.46% |
| Reject very long | 25,000,000 | 40.0 | 90.0 | ±2.00% |
`);
  });
});
