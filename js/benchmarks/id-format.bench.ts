import { test } from "vitest";

// Loaded by a computed path, so that type checking does not need a build.
const builtLibrary = new URL("../dist/index.js", import.meta.url).href;
const { IdFormat }: typeof import("../src/index.js") = await import(builtLibrary);

const taskIds = new IdFormat("TASK");

// The names are the same in every language, so that results can be compared. Each operation returns
// its result, which keeps the engine from optimizing the call away.
test("Generate", { timeout: 60_000 }, async ({ bench }) => {
  await bench("Generate", () => taskIds.generate()).run();
});

test.for([
  { name: "Parse canonical", input: "TASK-7K2QXM9PZT", expected: "TASK-7K2QXM9PZT" },
  { name: "Parse normalized", input: "task-7k2qxmoilt", expected: "TASK-7K2QXM011T" },
  // The right length and Prefix, so that only the check of the Body can reject it.
  { name: "Reject invalid", input: "TASK-7K2QXM9PZU", expected: undefined },
  { name: "Reject very long", input: "TASK-".padEnd(1_000_000, "0"), expected: undefined },
])("$name", { timeout: 60_000 }, async ({ name, input, expected }, { bench, expect }) => {
  expect(taskIds.tryParse(input)).toBe(expected);
  await bench(name, () => taskIds.tryParse(input)).run();
});
