# Go library

@CLAUDE-baseline.md

The baseline is a copy of the one in
[go-task-api](https://github.com/farooq-teqniqly/go-task-api), and its rules on handlers, stores
and `cmd/api` do not apply to a library.

- Module `github.com/farooq-teqniqly/domainid/go`, package `domainid`.
- The `go` directive names the previous Go release, not the current one, because the library
  supports both. CI tests both.
- Standard library only.
- `pre-commit` vets the whole module, not only the packages with staged files.
- CI rejects a default attribution in the PR description only; commit messages rely on the
  `commit-msg` hook.
