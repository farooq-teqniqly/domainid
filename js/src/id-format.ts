import { BodyFormat } from "./body-format.js";
import { Prefix } from "./prefix.js";

const SEPARATOR = "-";

/** The Prefix and Body length that every ID of one kind of entity shares. Instances are immutable. */
export class IdFormat {
  /** The part of an ID before the hyphen. */
  readonly prefix: string;

  /** The number of characters in an ID after the hyphen. */
  readonly bodyLength: number;

  readonly #bodyFormat: BodyFormat;

  /**
   * Defines an ID Format.
   *
   * @param prefix - 2 to 8 characters, each `A-Z` or `0-9`. 4 characters are recommended.
   * @param bodyLength - A whole number from 6 to 32. Defaults to 10.
   * @throws {TypeError} If `prefix` is not a string, or `bodyLength` is given and is not a number.
   * @throws {RangeError} If an argument breaks one of the rules above.
   */
  constructor(prefix: string, bodyLength?: number) {
    this.prefix = new Prefix(prefix).value;
    this.#bodyFormat = new BodyFormat(bodyLength);
    this.bodyLength = this.#bodyFormat.length;
    Object.freeze(this);
  }

  /**
   * Creates a new ID with a random Body. The random source is cryptographically secure, and every
   * Body character is equally likely.
   *
   * @returns A canonical ID.
   */
  generate(): string {
    return this.prefix + SEPARATOR + this.#bodyFormat.generate();
  }

  /**
   * Converts an ID to its canonical uppercase form. Letter case is ignored, and in the Body `O`
   * reads as `0`, and `I` and `L` read as `1`.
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
    if (!upper.startsWith(prefixAndSeparator)) {
      return undefined;
    }

    const body = this.#bodyFormat.tryParse(upper.slice(prefixAndSeparator.length));
    return body === undefined ? undefined : prefixAndSeparator + body;
  }

  /**
   * Checks whether `tryParse` would accept a string. An ID that is not in canonical form, such as a
   * lowercase one, is valid.
   *
   * @param id - The string to check. It is not trimmed.
   * @throws {TypeError} If `id` is not a string.
   */
  isValid(id: string): boolean {
    return this.tryParse(id) !== undefined;
  }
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
