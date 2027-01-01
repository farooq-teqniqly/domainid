const MIN_LENGTH = 2;
const MAX_LENGTH = 8;

/** A valid Prefix. Instances are immutable. */
export class Prefix {
  /** The Prefix as a string. */
  readonly value: string;

  /**
   * Checks and wraps a Prefix.
   *
   * @param prefix - 2 to 8 characters, each `A-Z` or `0-9`.
   * @throws {TypeError} If `prefix` is not a string.
   * @throws {RangeError} If `prefix` breaks the rule above.
   */
  constructor(prefix: string) {
    assertIsString(prefix);
    assertValidLength(prefix);
    assertValidCharacters(prefix);

    this.value = prefix;
    Object.freeze(this);
  }
}

function assertIsString(prefix: string): void {
  if (typeof prefix !== "string") {
    throw new TypeError("prefix must be a string.");
  }
}

function assertValidLength(prefix: string): void {
  if (prefix.length < MIN_LENGTH || prefix.length > MAX_LENGTH) {
    throw new RangeError(
      `prefix must have ${MIN_LENGTH} to ${MAX_LENGTH} characters, but has ${prefix.length}.`,
    );
  }
}

function assertValidCharacters(prefix: string): void {
  if (!/^[A-Z0-9]+$/.test(prefix)) {
    throw new RangeError("prefix must contain only the characters A-Z and 0-9.");
  }
}
