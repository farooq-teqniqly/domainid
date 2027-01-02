# @farooq-teqniqly-us/domainid

Generate, parse and validate readable prefixed IDs, such as `TASK-7K2QXM9PZT`.

- Runs on Node.js 22 or later and on Cloudflare Workers
- ES modules only, with TypeScript declarations included
- No runtime dependencies

## Installation

```sh
npm install @farooq-teqniqly-us/domainid
```

## Usage

Define one ID Format per kind of entity, and share it across your application:

```ts
import { IdFormat } from "@farooq-teqniqly-us/domainid";

const taskIds = new IdFormat("TASK");

// Generate
const id = taskIds.generate(); // Such as "TASK-7K2QXM9PZT"

// Parse: returns the canonical ID, or undefined
taskIds.tryParse("task-7k2qxm9pzt"); // "TASK-7K2QXM9PZT"
taskIds.tryParse("USER-7K2QXM9PZT"); // undefined

// Validate
taskIds.isValid("task-7k2qxm9pzt"); // true
taskIds.isValid("TASK-123"); // false
```

Store and compare the string that `tryParse` returns, not the one you were given. Each ID has one
canonical form, so a plain `===` or a database lookup then finds it.

## Defining an ID Format

An ID is a Prefix, a hyphen and a random Body. `new IdFormat(prefix, bodyLength)` sets the first and
the length of the last:

| Argument | Rule |
| --- | --- |
| `prefix` | 2 to 8 characters, each `A-Z` or `0-9`. 4 characters are recommended. Lowercase is rejected. |
| `bodyLength` | A whole number from 6 to 32. Defaults to 10. |

Both are also read-only properties of the ID Format.

### Short Bodies collide

The library does not detect collisions. A Body of 6 characters has about 1 billion possible values,
so a collision becomes likely at around 30,000 IDs per Prefix. Keep the default of 10 or go longer
unless you will only ever have a few IDs, and put a unique constraint on the column that stores
them.

## What parsing accepts

`tryParse` and `isValid` accept the same strings:

- Letter case is ignored.
- In the Body, `O` reads as `0`, and `I` and `L` read as `1`. The Prefix gets no such substitution,
  so `T0DO` and `TODO` stay different.
- The Prefix and the Body length must match the ID Format exactly.
- Apart from those substitutes, the Body can contain only Crockford base32 characters:
  `0123456789ABCDEFGHJKMNPQRSTVWXYZ`. `U` is not one of them.
- Input is not trimmed. Whitespace, extra hyphens and non-ASCII characters make it invalid.

## How errors are reported

An invalid ID is an ordinary result, not an exception. Only a mistake in the calling code throws:

| Call | Invalid value | Wrong type |
| --- | --- | --- |
| `new IdFormat(prefix, bodyLength)` | Throws `RangeError` | Throws `TypeError` |
| `tryParse(id)` | Returns `undefined` | Throws `TypeError` if `id` is not a string |
| `isValid(id)` | Returns `false` | Throws `TypeError` if `id` is not a string |

A missing value, such as an absent query parameter, is `undefined` and so has the wrong type. Check
for it before parsing.

## Benchmarks

[Results for each release](https://github.com/farooq-teqniqly/domainid/blob/main/docs/benchmarks.md)
are in the repository.

## License

[MIT](https://github.com/farooq-teqniqly/domainid/blob/main/LICENSE)
