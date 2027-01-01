import { InvalidIdError } from "./invalid-id-error.js";

const MIN_PREFIX_LENGTH = 2;
const MAX_PREFIX_LENGTH = 8;
const MIN_BODY_LENGTH = 6;
const MAX_BODY_LENGTH = 32;
const DEFAULT_BODY_LENGTH = 10;
const SEPARATOR = "-";
const BODY_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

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

  /**
   * Creates a new ID with a random Body. The random source is cryptographically secure, and every
   * Body character is equally likely.
   *
   * @returns A canonical ID.
   */
  generate(): string {
    return this.prefix + SEPARATOR + randomBody(this.bodyLength);
  }

  /**
   * Converts an ID to its canonical uppercase form. Letter case is ignored, and in the Body `O`
   * reads as `0`, and `I` and `L` read as `1`.
   *
   * @param id - The string to parse. It is not trimmed.
   * @returns The canonical ID.
   * @throws {TypeError} If `id` is not a string.
   * @throws {InvalidIdError} If `id` is not a valid ID of this ID Format.
   */
  parse(id: string): string {
    const canonical = this.tryParse(id);
    if (canonical === undefined) {
      throw new InvalidIdError(
        `id must be "${this.prefix}${SEPARATOR}" followed by ${this.bodyLength} Crockford base32 characters.`,
      );
    }
    return canonical;
  }

  /**
   * Converts an ID to its canonical form as `parse` does, but reports an invalid one without
   * throwing.
   *
   * @param id - The string to parse. It is not trimmed.
   * @returns The canonical ID, or `undefined` if `id` is not a valid ID of this ID Format.
   * @throws {TypeError} If `id` is not a string.
   */
  tryParse(id: string): string | undefined {
    assertIsString(id);

    const prefixAndSeparator = this.prefix + SEPARATOR;
    // Checked first, so that the work below never grows with the length of hostile input.
    if (id.length !== prefixAndSeparator.length + this.bodyLength || !hasOnlyIdCharacters(id)) {
      return undefined;
    }

    const upper = id.toUpperCase();
    const body = substituteLookalikes(upper.slice(prefixAndSeparator.length));
    if (!upper.startsWith(prefixAndSeparator) || !hasOnlyBodyCharacters(body)) {
      return undefined;
    }
    return prefixAndSeparator + body;
  }

  /**
   * Checks whether `parse` would accept a string. An ID that is not in canonical form, such as a
   * lowercase one, is valid.
   *
   * @param id - The string to check. It is not trimmed.
   * @throws {TypeError} If `id` is not a string.
   */
  isValid(id: string): boolean {
    return this.tryParse(id) !== undefined;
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

function randomBody(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, toBodyCharacter).join("");
}

// The alphabet has 32 characters, so the low 5 bits of a random byte pick one without bias.
function toBodyCharacter(byte: number): string {
  return BODY_ALPHABET.charAt(byte & 0b11111);
}

function assertIsString(id: string): void {
  if (typeof id !== "string") {
    throw new TypeError("id must be a string.");
  }
}

// Rules out non-ASCII input before toUpperCase, which would turn some of it into valid letters.
function hasOnlyIdCharacters(id: string): boolean {
  return /^[0-9A-Za-z-]+$/.test(id);
}

function substituteLookalikes(upperBody: string): string {
  return upperBody.replaceAll("O", "0").replaceAll(/[IL]/g, "1");
}

function hasOnlyBodyCharacters(body: string): boolean {
  return /^[0-9A-HJKMNP-TV-Z]+$/.test(body);
}
