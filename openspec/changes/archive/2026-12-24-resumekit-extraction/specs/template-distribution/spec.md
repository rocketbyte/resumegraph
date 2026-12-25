## ADDED Requirements

### Requirement: The builder is published as versioned public packages

The resume builder SHALL be published to the public npm registry as `@resumekit/react` and its
schemas as `@resumekit/schema`, from the `rocketbyte/resumekit` repository, under the MIT license
(bundled fonts under their own SIL OFL 1.1 license, whose text ships with them). Both packages SHALL
always be released together under the same version. `@resumekit/schema` SHALL depend on nothing but
`zod`, declared as a peer dependency.

#### Scenario: The schema package installs without React

- **WHEN** `@resumekit/schema` is installed into a project that has `zod` but not React
- **THEN** it installs with no missing-peer warning, and its modules import nothing but `zod`

#### Scenario: Both packages share a version

- **WHEN** a release is published
- **THEN** `@resumekit/schema` and `@resumekit/react` are published at the same version number

### Requirement: The packages are built for distribution

Each package SHALL publish ESM with TypeScript declarations through an explicit `exports` map, and
SHALL publish only allow-listed files. `react` and `react-dom` (for `@resumekit/react`) and `zod`
(for `@resumekit/schema`) SHALL be peer dependencies, never bundled. Stylesheets SHALL be declared
as side effects and be reachable only through named exports. Every pull request SHALL pass
`publint` and `@arethetypeswrong/cli`, and SHALL compare the packed file list against a committed
snapshot.

#### Scenario: React is not bundled

- **WHEN** the built `@resumekit/react` entry is inspected
- **THEN** it imports `react` rather than containing a copy of it

#### Scenario: An unlisted file is not published

- **WHEN** a pull request adds a file that the packed file list does not expect
- **THEN** the snapshot check fails until the snapshot is deliberately updated

#### Scenario: Types resolve for consumers

- **WHEN** `@arethetypeswrong/cli` checks the packed tarball under the ESM-only profile
- **THEN** it reports no problems for any entry point

### Requirement: Releases are reviewed, provenanced and semantically versioned

A package SHALL be published only from the release workflow of `rocketbyte/resumekit` on `main`,
through npm trusted publishing with provenance. Repository secrets SHALL NOT hold an npm token.
Every change merged to `main` SHALL be titled as a Conventional Commit, from which the version and changelog are derived. A change that rejects data the previous version
accepted, removes or renames an export or a template id, or raises a peer range SHALL be released as
a breaking version (the minor while below 1.0).

#### Scenario: Published versions carry provenance

- **WHEN** a version is viewed on npm
- **THEN** it carries a provenance attestation linking it to the release workflow run and commit

#### Scenario: A pull request titled outside the convention

- **WHEN** a pull request's title is not a Conventional Commit
- **THEN** CI fails

### Requirement: resumegraph pins one exact version

resumegraph SHALL consume `@resumekit/schema` and `@resumekit/react` at one exact version, declared
once in a pnpm catalog, so that every surface built from a commit uses the same template catalog.
`libs/core` SHALL re-export the schemas it previously defined, so that its consumers' imports don't
change. Only the web app and the marketing site (the latter only `@resumekit/react/static*`) SHALL
import `@resumekit/react`. The API SHALL use the package only as a build-time source of the export
bundle.

#### Scenario: Surfaces cannot drift

- **WHEN** the web app, the API and the marketing site are built from the same commit
- **THEN** they resolve the same `@resumekit/*` version

#### Scenario: An API import of the React package is refused

- **WHEN** a module in `apps/api` or `libs/agents` imports `@resumekit/react`
- **THEN** lint fails

### Requirement: A local resumekit checkout can be linked for development

A developer SHALL be able to point resumegraph at a sibling resumekit checkout with one command and
undo it with another. While it is linked, source edits to the packages SHALL appear in the running
web app through hot reload, and in type checking, with no package build and no reinstall. While
linked and while installed from the registry alike, exactly one copy of `react` and `zod` SHALL be
loaded. A linked state SHALL NOT be committable.

#### Scenario: An edit appears without a build

- **WHEN** resumekit is linked, the web app is being served, and a template's source file is edited
  in the resumekit checkout
- **THEN** the served page updates without running any build or install

#### Scenario: The registry install ignores source

- **WHEN** resumegraph is installed from the registry (not linked)
- **THEN** the packages resolve to their built `dist` files

#### Scenario: A committed link is refused

- **WHEN** a commit contains a `link:` specifier for an `@resumekit` package
- **THEN** CI fails
