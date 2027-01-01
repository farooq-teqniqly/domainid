import { describe, expect, it } from "vitest";

import { IdFormat } from "../src/index.js";
import { loadSharedCases } from "./shared-cases.js";

const definitions = loadSharedCases("definitions");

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
});
