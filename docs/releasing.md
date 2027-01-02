# Releasing

Each library is released on its own, by pushing a tag. Only the JavaScript release is set up so far.

Steps marked **Manual** are done by the maintainer. The workflow does the rest.

## The Sentry dashboard

[domainid benchmarks](https://teqniqly.sentry.io/dashboard/11322359/) charts the mean and p99 of each
operation as stacked bars, for all three languages, and lists them by version in a table. It covers
the 30 days that Sentry keeps metrics. The Releases filter does not list these versions, because
metrics alone do not create a release in Sentry.

Its definition is [`dashboard.json`](../sentry/dashboard.json), so change the two together.
[`dashboard.sh`](../sentry/dashboard.sh) moves it each way, and needs Bash, `jq` and a signed-in
[Sentry CLI](https://cli.sentry.dev/):

```sh
bash sentry/dashboard.sh diff     # how the file differs from Sentry
bash sentry/dashboard.sh export   # after editing in Sentry, then commit the file
bash sentry/dashboard.sh apply    # after editing the file
```

Nothing does this automatically. `apply` replaces every chart, so it shows the differences and asks
first: export any change made in Sentry before you apply. The script finds the dashboard by the id in
[`dashboard.id`](../sentry/dashboard.id), so renaming it is safe. It also offers to recreate a deleted
dashboard, which gets a new id and address: commit the id and update the link above.

A new or renamed metric needs a change to the dashboard too. A chart shows at most 10 series and the
table 20 rows, so check each `limit` when a language is added.

## JavaScript

Pushing a `js/vX.Y.Z` tag runs
[`publish-js.yaml`](../.github/workflows/publish-js.yaml). It checks the tag against the version in
`js/package.json`, runs all the JavaScript checks, and publishes to npm as
[`@farooq-teqniqly-us/domainid`](https://www.npmjs.com/package/@farooq-teqniqly-us/domainid).

A stable version gets the npm dist-tag `latest`, which `npm install` uses by default. A prerelease
such as `0.2.0-beta.1` gets `next`.

### One-time setup

#### Sentry

The benchmark workflow sends its results to Sentry, which keeps metrics for 30 days.
[`benchmarks.md`](benchmarks.md) is the permanent record. All three languages share one project and
one dashboard.

1. **Manual:** in the `teqniqly` organization on Sentry, create a Node.js project named `domainid`.
   Do not create an alert.
2. **Manual:** copy the project's DSN from its settings, under Client Keys (DSN), and save it as a
   repository secret. The command asks for the value:

   ```sh
   gh secret set SENTRY_DSN --repo farooq-teqniqly/domainid
   ```

3. **Manual:** run the benchmark workflow once with "Send to Sentry" ticked, so that the metrics
   exist to choose from. Step 2 of the release checklist has the command.
4. **Manual:** create the [dashboard](#the-sentry-dashboard) from its definition in the repo:

   ```sh
   bash sentry/dashboard.sh apply
   ```

   In a new Sentry project, first put the project's id in `projects` in `sentry/dashboard.json`.

#### npm

The workflow uses npm [trusted publishing](https://docs.npmjs.com/trusted-publishers), so the repo
stores no npm token. npm can trust a workflow only for a package that already exists, so a
placeholder version comes first. Do this setup when `0.1.0` is ready to release: npm drops the trust
if nothing is published through it within 2 days. Before adding the trust in step 4, do steps 2 to 5
of the release checklist for `0.1.0`. Its version is already set.

1. **Manual:** turn on two-factor authentication for an npm account that can publish to the
   `farooq-teqniqly-us` organization, and run `npm login`.
2. **Manual:** in an empty folder outside the repo, save this as `package.json`:

   ```json
   {
     "name": "@farooq-teqniqly-us/domainid",
     "version": "0.0.0",
     "description": "Placeholder. Use 0.1.0 or later."
   }
   ```

   Then publish it from that folder:

   ```sh
   npm publish --access public
   ```

3. **Manual:** deprecate the placeholder, so that anyone who installs it sees a warning:

   ```sh
   npm deprecate @farooq-teqniqly-us/domainid@0.0.0 "Placeholder. Use 0.1.0 or later."
   ```

4. **Manual:** on npmjs.com, open the package's Settings, then Trusted publishing, and add a GitHub
   Actions publisher. The values are case-sensitive, and npm does not check them until a release:

   | Field | Value |
   | --- | --- |
   | Organization or user | `farooq-teqniqly` |
   | Repository | `domainid` |
   | Workflow filename | `publish-js.yaml` |
   | Environment name | Leave empty |
   | Allowed actions | Allow `npm publish`, which is off by default |

5. **Manual:** release `0.1.0` from step 6 of the checklist below.
6. **Manual:** in the package's Settings, under Publishing access, choose "Require two-factor
   authentication and disallow tokens". Trusted publishing still works.
7. **Manual:** in the root `README.md`, remove the statement that the JavaScript library is not
   published.

### Each release

1. **Manual:** in a pull request, set the version and merge it. From `js/`:

   ```sh
   npm version X.Y.Z --no-git-tag-version
   ```

2. **Manual:** benchmark that commit, with "Send to Sentry" ticked:

   ```sh
   gh workflow run benchmark-js.yaml --ref main -f send-to-sentry=true
   ```

3. **Manual:** check that the run passed and that the Sentry dashboard shows mean and p99 for all
   five operations.
4. **Manual:** download the generated Markdown entry, the run's `benchmark-entry` artifact:

   ```sh
   gh run download <run-id> --name benchmark-entry
   ```

5. **Manual:** add the entry at the top of the JavaScript section in
   [`benchmarks.md`](benchmarks.md), then open and merge a pull request. For the first entry, remove
   the line that says there is none. The benchmarked commit is then one behind the one you tag. If
   anything other than the benchmark document merges in between, start again from step 2 and replace
   the entry for this version.
6. **Manual, optional:** rehearse. This runs everything except publish:

   ```sh
   gh workflow run publish-js.yaml -f tag=js/vX.Y.Z
   ```

   A tag that does not match the version fails the run, and nothing is published either way.
7. **Manual:** compare the commit named in the benchmark entry with the merge commit from step 5.
   This must print only `docs/benchmarks.md`. Otherwise start again from step 2:

   ```sh
   git fetch origin main
   git diff --name-only <benchmarked-commit> <merge-commit>
   ```

   Then tag that merge commit, not whatever `main` is by now, and push the tag:

   ```sh
   git tag js/vX.Y.Z <merge-commit>
   git push origin js/vX.Y.Z
   ```

8. The workflow checks, packs and publishes the version.
9. **Manual:** confirm that the run passed and that the version has the right dist-tag:

   ```sh
   npm view @farooq-teqniqly-us/domainid dist-tags
   ```

### If a release fails

- **The benchmark run fails at "Send to Sentry":** the Markdown entry is still attached to the run.
  Check the `SENTRY_DSN` secret, then start again from step 2.
- **The tag does not match the version:** nothing was published. Delete the tag with
  `git push --delete origin js/vX.Y.Z` and `git tag --delete js/vX.Y.Z`, then push the right one.
- **The publish job fails with `ENEEDAUTH`:** the trusted publisher is missing, expired or does not
  match the table above. Delete it, add it again and re-run the failed job.
- **npm refuses to apply `latest`:** a higher stable version is already published. The workflow does
  not support releasing a fix for an older version.
- **The version was published but is broken:** npm never accepts the same version twice. Deprecate
  it and release a new one.
