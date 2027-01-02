# JavaScript library

@CLAUDE-baseline.md

The baseline comes from
[claude-templates](https://github.com/farooq-teqniqly/claude-templates); update it there first.
This library departs from it as follows:

- **It is written in TypeScript**, so types go in signatures, not JSDoc. Source files are `.ts` and
  tests are `tests/<module>.test.ts`.
- TypeScript stays on 6.0 until `typescript-eslint` supports 7.
- `src/` uses Web APIs only, such as `crypto.getRandomValues`, because the package also runs on
  Cloudflare Workers. `npm run build` fails on a Node API; `npm run typecheck` does not.
- ID generation has no injectable random source. Its tests check properties of real output, with
  samples sized so that a false failure is negligible.
- Only `IdFormat` is public. The other modules in `src/` are internal and have no test files of their
  own: `tests/id-format.test.ts` covers them through `IdFormat`.
- `tests/package/` is the exception to one test file per module. It builds and packs the library,
  installs it in a temporary project outside the repo, and uses it from TypeScript, Node and
  `workerd`. A new module in `src/` adds two files to its list of package contents.
- `scripts/` holds release tooling. It runs on Node and is not in the package. Its tests run each
  script as a command, so it has no measured coverage and SonarCloud excludes it.
- `npm run bench` builds the library, runs `benchmarks/` against `dist/` and writes the results to
  `benchmark-results/`, which Git ignores. It needs no Sentry access. Operation names and the results
  format in `scripts/benchmark-format.ts` are shared with Go and .NET, so keep them free of anything
  specific to JavaScript.
- The `glob` override in `package.json` replaces a vulnerable version that `@sentry/node` brings in.
  Remove it when `npm audit` passes without it.
- The npm package is `@farooq-teqniqly-us/domainid`. Releases follow
  [`docs/releasing.md`](../docs/releasing.md).
- There is no `prepare` script to turn on the hooks: see the root `README.md`.
