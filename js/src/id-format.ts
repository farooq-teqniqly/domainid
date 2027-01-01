const MIN_PREFIX_LENGTH = 2;
const MAX_PREFIX_LENGTH = 8;
const MIN_BODY_LENGTH = 6;
const MAX_BODY_LENGTH = 32;
const DEFAULT_BODY_LENGTH = 10;

/** The Prefix and Body length that every ID of one kind of entity shares. Instances are immutable. */
export class IdFormat {
  /** The part of an ID before the hyphen. */
  readonly prefix: string;

  /** The number of characters in an ID after the hyphen. */
  readonly bodyLength: number;

  /**
   * Defines an ID Format.
   *
   * @param prefix - 2 to 8 characters, each `A-Z` or `0-9`. 4 characters are recommended.
   * @param bodyLength - A whole number from 6 to 32. Defaults to 10.
   * @throws {TypeError} If `prefix` is not a string, or `bodyLength` is given and is not a number.
   * @throws {RangeError} If an argument breaks one of the rules above.
   */
  constructor(prefix: string, bodyLength: number = DEFAULT_BODY_LENGTH) {
    assertValidPrefix(prefix);
    assertValidBodyLength(bodyLength);

    this.prefix = prefix;
    this.bodyLength = bodyLength;
    Object.freeze(this);
  }
}

function assertValidPrefix(prefix: string): void {
  if (typeof prefix !== "string") {
    throw new TypeError("prefix must be a string.");
  }
  if (prefix.length < MIN_PREFIX_LENGTH || prefix.length > MAX_PREFIX_LENGTH) {
    throw new RangeError(
      `prefix must have ${MIN_PREFIX_LENGTH} to ${MAX_PREFIX_LENGTH} characters, but has ${prefix.length}.`,
    );
  }
  if (!/^[A-Z0-9]+$/.test(prefix)) {
    throw new RangeError("prefix must contain only the characters A-Z and 0-9.");
  }
}

function assertValidBodyLength(bodyLength: number): void {
  if (typeof bodyLength !== "number") {
    throw new TypeError("bodyLength must be a number.");
  }
  if (!Number.isInteger(bodyLength)) {
    throw new RangeError(`bodyLength must be a whole number, but is ${bodyLength}.`);
  }
  if (bodyLength < MIN_BODY_LENGTH || bodyLength > MAX_BODY_LENGTH) {
    throw new RangeError(
      `bodyLength must be from ${MIN_BODY_LENGTH} to ${MAX_BODY_LENGTH}, but is ${bodyLength}.`,
    );
  }
}
