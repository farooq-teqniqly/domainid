import { readFileSync } from "node:fs";

interface DefinitionCase {
  name: string;
  prefix: string;
  bodyLength?: number;
  /** Set only when `bodyLength` is omitted. */
  expectedBodyLength?: number;
  valid: boolean;
}

interface ParsingCase {
  name: string;
  prefix: string;
  bodyLength?: number;
  input: string;
  /** Set only when `valid` is true. */
  canonical?: string;
  valid: boolean;
}

interface SharedCases {
  definitions: DefinitionCase[];
  parsing: ParsingCase[];
}

const casesUrl = new URL("../../testdata/cases.json", import.meta.url);

// Vitest skips an empty table without failing, so a missing or empty group must throw here.
export function loadSharedCases<Group extends keyof SharedCases>(group: Group): SharedCases[Group] {
  const cases = (JSON.parse(readFileSync(casesUrl, "utf8")) as Partial<SharedCases>)[group];
  if (!Array.isArray(cases) || cases.length === 0) {
    throw new Error(`The shared test cases have no "${group}" group, or it is empty.`);
  }
  return cases;
}
