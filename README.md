# domainid

Readable prefixed Crockford base32 IDs, such as `TASK-7K2QXM9PZT`, for Go, .NET and JavaScript.

The libraries are in progress and not published yet: the JavaScript one can define an ID Format
and generate, parse and validate IDs, and the Go and .NET ones are not started. Usage is in each
package's own README: [JavaScript](js/README.md). The
[spec](https://github.com/farooq-teqniqly/domainid/issues/1) describes the ID format and the
planned packages, and [`GLOSSARY.md`](GLOSSARY.md) defines the terms.

## Layout

| Path | Contents |
| --- | --- |
| `go/` | Go module `github.com/farooq-teqniqly/domainid/go` |
| `dotnet/` | .NET package `Teqniqly.DomainId` |
| `js/` | npm package `@farooq-teqniqly-us/domainid`, in TypeScript |
| `testdata/` | Shared test cases that every implemented library runs |
| `sentry/` | The [Sentry dashboard](docs/releasing.md#the-sentry-dashboard) that charts the benchmarks |
| `docs/adr/` | Decision records |
| [`docs/benchmarks.md`](docs/benchmarks.md) | Benchmark results of each release |
| [`docs/releasing.md`](docs/releasing.md) | How to release the libraries; only JavaScript is set up so far |

## Development

### Required tooling

- [Go](https://go.dev/dl/), the current or previous release
- [.NET SDK](https://dotnet.microsoft.com/download) 10.0.300 or a later 10.0 feature band
- [Node.js](https://nodejs.org/) 22.18 or a later 22 release, 24, or 26 or newer; the lint and test tools need it
- [actionlint](https://github.com/rhysd/actionlint/releases) and
  [ShellCheck](https://github.com/koalaman/shellcheck/releases), to commit a workflow or shell script

You need only the toolchain of the language you change, but a change to the hooks or workflows runs
the checks of all three on push.

### Git hooks

Turn them on once per clone:

```sh
git config core.hooksPath .githooks
```

`pre-commit` formats and lints staged files, `commit-msg` enforces Conventional Commits, and
`pre-push` runs the tests of each language the push touches. The JavaScript checks in `pre-commit`
need `npm ci` in `js/` first.

### Build and test

Run these from the language's folder:

| Folder | Commands |
| --- | --- |
| `go/` | `go vet ./...` and `go test ./...` |
| `dotnet/` | `dotnet test Teqniqly.DomainId.slnx` |
| `js/` | `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build` and `npm test` |

`npm run bench` in `js/` runs the JavaScript benchmarks and writes the results to
`js/benchmark-results/`.

## License

[MIT](LICENSE)
