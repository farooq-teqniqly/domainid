/** Thrown when a string is not a valid ID of the ID Format that parsed it. */
export class InvalidIdError extends Error {
  override readonly name = "InvalidIdError";
}
