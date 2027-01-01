const MIN_LENGTH = 6;
const MAX_LENGTH = 32;
const DEFAULT_LENGTH = 10;
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** The length and character rules that the Bodies of one ID Format share. Instances are immutable. */
export class BodyFormat {
  /** The number of characters in a Body. */
  readonly length: number;

  /**
   * Defines the Bodies of an ID Format.
   *
   * @param bodyLength - A whole number from 6 to 32. Defaults to 10.
   * @throws {TypeError} If `bodyLength` is given and is not a number.
   * @throws {RangeError} If `bodyLength` breaks the rule above.
   */
  constructor(bodyLength: number = DEFAULT_LENGTH) {
    assertIsNumber(bodyLength);
    assertIsWholeNumber(bodyLength);
    assertInRange(bodyLength);

    this.length = bodyLength;
    Object.freeze(this);
  }

  /**
   * Creates a random Body. The random source is cryptographically secure, and every character is
   * equally likely.
   *
   * @returns A canonical Body.
   */
  generate(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(this.length));
    return Array.from(bytes, toBodyCharacter).join("");
  }

  /**
   * Converts a Body to its canonical form: `O` reads as `0`, and `I` and `L` read as `1`.
   *
   * @param upperBody - An uppercase string that already has this format's length.
   * @returns The canonical Body, or `undefined` if a character is not allowed in a Body.
   */
  tryParse(upperBody: string): string | undefined {
    const body = substituteLookalikes(upperBody);
    return hasOnlyBodyCharacters(body) ? body : undefined;
  }
}

function assertIsNumber(bodyLength: number): void {
  if (typeof bodyLength !== "number") {
    throw new TypeError("bodyLength must be a number.");
  }
}

function assertIsWholeNumber(bodyLength: number): void {
  if (!Number.isInteger(bodyLength)) {
    throw new RangeError(`bodyLength must be a whole number, but is ${bodyLength}.`);
  }
}

function assertInRange(bodyLength: number): void {
  if (bodyLength < MIN_LENGTH || bodyLength > MAX_LENGTH) {
    throw new RangeError(
      `bodyLength must be from ${MIN_LENGTH} to ${MAX_LENGTH}, but is ${bodyLength}.`,
    );
  }
}

// The alphabet has 32 characters, so the low 5 bits of a random byte pick one without bias.
function toBodyCharacter(byte: number): string {
  return ALPHABET.charAt(byte & 0b11111);
}

function substituteLookalikes(upperBody: string): string {
  return upperBody.replaceAll("O", "0").replaceAll(/[IL]/g, "1");
}

function hasOnlyBodyCharacters(body: string): boolean {
  return /^[0-9A-HJKMNP-TV-Z]+$/.test(body);
}
