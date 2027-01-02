# Releasing

Each library is released on its own, by pushing a tag. Only the JavaScript release is set up so far.

Steps marked **Manual** are done by the maintainer. The workflow does the rest.

## JavaScript

Pushing a `js/vX.Y.Z` tag runs
[`publish-js.yaml`](../.github/workflows/publish-js.yaml). It checks the tag against the version in
`js/package.json`, runs all the JavaScript checks, and publishes to npm as
[`@farooq-teqniqly-us/domainid`](https://www.npmjs.com/package/@farooq-teqniqly-us/domainid).

A stable version gets the npm dist-tag `latest`, which `npm install` uses by default. A prerelease
such as `0.2.0-beta.1` gets `next`.

### One-time setup

The workflow uses npm [trusted publishing](https://docs.npmjs.com/trusted-publishers), so the repo
stores no npm token. npm can trust a workflow only for a package that already exists, so a
placeholder version comes first. Do this setup when `0.1.0` is ready to release: npm drops the trust
if nothing is published through it within 2 days.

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

5. **Manual:** release `0.1.0` with the checklist below. The version is already set, so skip step 1.
6. **Manual:** in the package's Settings, under Publishing access, choose "Require two-factor
   authentication and disallow tokens". Trusted publishing still works.
7. **Manual:** in the root `README.md`, remove the statement that the JavaScript library is not
   published.

### Each release

1. **Manual:** in a pull request, set the version and merge it. From `js/`:

   ```sh
   npm version X.Y.Z --no-git-tag-version
   ```

2. **Manual, optional:** rehearse. This runs everything except publish:

   ```sh
   gh workflow run publish-js.yaml -f tag=js/vX.Y.Z
   ```

   A tag that does not match the version fails the run, and nothing is published either way.
3. **Manual:** tag the merged commit and push the tag:

   ```sh
   git switch main
   git pull
   git tag js/vX.Y.Z
   git push origin js/vX.Y.Z
   ```

4. The workflow checks, packs and publishes the version.
5. **Manual:** confirm that the run passed and that the version has the right dist-tag:

   ```sh
   npm view @farooq-teqniqly-us/domainid dist-tags
   ```

### If a release fails

- **The tag does not match the version:** nothing was published. Delete the tag with
  `git push --delete origin js/vX.Y.Z` and `git tag --delete js/vX.Y.Z`, then push the right one.
- **The publish job fails with `ENEEDAUTH`:** the trusted publisher is missing, expired or does not
  match the table above. Delete it, add it again and re-run the failed job.
- **npm refuses to apply `latest`:** a higher stable version is already published. The workflow does
  not support releasing a fix for an older version.
- **The version was published but is broken:** npm never accepts the same version twice. Deprecate
  it and release a new one.
