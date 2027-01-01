import { describe, expect, it } from "vitest";

import { IdFormat, InvalidIdError } from "../src/index.js";
import { loadSharedCases } from "./shared-cases.js";

const definitions = loadSharedCases("definitions");
const parsing = loadSharedCases("parsing");

describe("IdFormat", () => {
  it.each(definitions.filter(({ valid }) => valid))(
    "ValidDefinition_ExposesPrefixAndBodyLength ($name)",
    ({ prefix, bodyLength, expectedBodyLength = bodyLength }) => {
      // Act
      const format = new IdFormat(prefix, bodyLength);

      // Assert
      expect(format.prefix).toBe(prefix);
      expect(format.bodyLength).toBe(expectedBodyLength);
    },
  );

  it.each(definitions.filter(({ valid }) => !valid))(
    "InvalidDefinition_ThrowsRangeError ($name)",
    ({ prefix, bodyLength, valid }) => {
      // Act / Assert
      expect(() => new IdFormat(prefix, bodyLength)).toThrow(RangeError);
      // A case with a missing or misspelled `valid` also lands in this table.
      expect(valid).toBe(false);
    },
  );

  it.each([6.5, 10.000001, NaN, Infinity, -Infinity])(
    "BodyLengthNotAWholeNumber_ThrowsRangeError (%s)",
    (bodyLength) => {
      // Act / Assert
      expect(() => new IdFormat("TASK", bodyLength)).toThrow(RangeError);
    },
  );

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["number", 42],
    ["array", ["TASK"]],
    ["String object", new String("TASK")],
  ])("PrefixMissingOrNotAString_ThrowsTypeError (%s)", (_type, prefix) => {
    // Act / Assert
    expect(() => new IdFormat(prefix as never)).toThrow(TypeError);
  });

  it.each([
    ["null", null],
    ["string", "10"],
    ["bigint", 10n],
    ["options object", { bodyLength: 10 }],
  ])("BodyLengthNotANumber_ThrowsTypeError (%s)", (_type, bodyLength) => {
    // Act / Assert
    expect(() => new IdFormat("TASK", bodyLength as never)).toThrow(TypeError);
  });

  it.each([
    ["prefix", "USER"],
    ["bodyLength", 12],
  ])("PropertyAssigned_ThrowsAndKeepsValue (%s)", (property, value) => {
    // Arrange
    const format = new IdFormat("TASK", 10);

    // Act / Assert
    expect(() => Object.assign(format, { [property]: value })).toThrow(TypeError);
    expect(format).toMatchObject({ prefix: "TASK", bodyLength: 10 });
  });

  it.each(parsing.filter(({ valid }) => valid))(
    "ValidId_ParsesToCanonicalForm ($name)",
    ({ prefix, bodyLength, input, canonical }) => {
      // Arrange
      const format = new IdFormat(prefix, bodyLength);

      // Act / Assert
      // A missing or misspelled `canonical` would match the `undefined` of a failed tryParse.
      expect(canonical).toBeTypeOf("string");
      expect(format.parse(input)).toBe(canonical);
      expect(format.tryParse(input)).toBe(canonical);
      expect(format.isValid(input)).toBe(true);
    },
  );

  it.each(parsing.filter(({ valid }) => !valid))(
    "InvalidId_IsRejected ($name)",
    ({ prefix, bodyLength, input, valid }) => {
      // Arrange
      const format = new IdFormat(prefix, bodyLength);

      // Act / Assert
      expect(() => format.parse(input)).toThrow(InvalidIdError);
      expect(format.tryParse(input)).toBeUndefined();
      expect(format.isValid(input)).toBe(false);
      // A case with a missing or misspelled `valid` also lands in this table.
      expect(valid).toBe(false);
    },
  );

  it("VeryLongInput_IsRejected", () => {
    // Arrange
    const format = new IdFormat("TASK");
    const input = `TASK-${"0".repeat(10_000_000)}`;

    // Act / Assert
    expect(() => format.parse(input)).toThrow(InvalidIdError);
    expect(format.tryParse(input)).toBeUndefined();
    expect(format.isValid(input)).toBe(false);
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["number", 42],
    ["array", ["TASK-7K2QXM9PZT"]],
    ["String object", new String("TASK-7K2QXM9PZT")],
  ])("IdMissingOrNotAString_ThrowsTypeError (%s)", (_type, id) => {
    // Arrange
    const format = new IdFormat("TASK");

    // Act / Assert
    expect(() => format.parse(id as never)).toThrow(TypeError);
    expect(() => format.tryParse(id as never)).toThrow(TypeError);
    expect(() => format.isValid(id as never)).toThrow(TypeError);
  });
});

describe("InvalidIdError", () => {
  it("ThrownByParse_IsAnErrorWithItsOwnName", () => {
    // Arrange
    const format = new IdFormat("TASK");

    // Act / Assert
    expect(() => format.parse("")).toThrow(Error);
    expect(() => format.parse("")).toThrow(expect.objectContaining({ name: "InvalidIdError" }));
  });
});
