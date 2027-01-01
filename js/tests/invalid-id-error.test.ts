import { describe, expect, it } from "vitest";

import { IdFormat } from "../src/index.js";

describe("InvalidIdError", () => {
  it("ThrownByParse_IsAnErrorWithItsOwnName", () => {
    // Arrange
    const format = new IdFormat("TASK");

    // Act / Assert
    expect(() => format.parse("")).toThrow(Error);
    expect(() => format.parse("")).toThrow(expect.objectContaining({ name: "InvalidIdError" }));
  });
});
