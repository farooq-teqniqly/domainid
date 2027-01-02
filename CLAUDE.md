# domainid conventions

Go, .NET and TypeScript libraries that generate, parse and validate `PREFIX-BODY` IDs. The spec is
[issue 1](https://github.com/farooq-teqniqly/domainid/issues/1); terms are in
[`GLOSSARY.md`](GLOSSARY.md).

Each language folder has its own `CLAUDE.md`, which imports the baseline for that language. The
rules here apply to the whole repo and win over a baseline.

## Whole-repo rules

- A behavior change starts in the shared test cases, `testdata/cases.json`, which the test suite of
  every implemented library runs. Nothing in that file may be specific to one language.
- The libraries deal in ID strings only. Typed IDs and database or JSON adapters stay out.
- Each language is versioned and released on its own, with tags `go/vX.Y.Z`, `dotnet/vX.Y.Z` and
  `js/vX.Y.Z`.
- Tooling config lives in the language's folder and commands run from there. Only the git hooks,
  the workflows, the Markdown rules and the shared Sentry dashboard in `sentry/` are at the root, so
  read a path or root-level file that a
  baseline names as relative to its language folder.
- `.githooks/pre-push` and the filters in `.github/workflows/ci.yaml` list the same paths; change
  both together. Any file in a language's folder except Markdown triggers its checks, whatever
  list a baseline gives.
- SonarCloud scans all three libraries in one analysis, the `sonarqube-analysis` CI job. Do not
  split it by language: scans of the same project replace each other.

## Commits and pull requests

- Never commit to `main`; use a branch and a pull request, squash merged.
- Conventional Commits, with the scope `go`, `dotnet` or `js` for a change to one library.
- Stop for approval before committing, unless the request asks for the commit.
- Commit messages, PR descriptions and comments end with exactly this line and no other
  attribution: `*Created by Farooq et Machina<sup>TM</sup>*`.

## Keeping docs current

Docs change in the same commit as the code that makes them stale. Before each commit, check the
staged diff against `README.md`, `docs/` and the `CLAUDE*.md` files. Link to the source of truth
instead of restating it.

## Agent skills

### Issue tracker

GitHub Issues, read and written through `gh api`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context. See `docs/agents/domain.md`.
