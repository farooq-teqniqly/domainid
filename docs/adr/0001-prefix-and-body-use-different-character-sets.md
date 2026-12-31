# Prefixes and bodies use different character sets

A Body uses strict Crockford base32, which leaves out `I`, `L`, `O` and `U`, but a Prefix may use any uppercase letter or digit. A Body is random and may be read aloud or retyped, so it benefits from those exclusions and from reading `O` as `0` and `I` or `L` as `1`. A Prefix is a constant chosen by a programmer, and applying the same rule would forbid natural names such as `USER`, `STU` and `CITY`.

## Considered Options

- **Crockford base32 for both.** This was the original intent, and it was dropped because of the forbidden names above.
- **The 30-character alphabet used by trakmark and trainfree** (no `0`, `1`, `I`, `L` or `O`). It is not a published standard, and their existing data is disposable, so nothing requires supporting it.
