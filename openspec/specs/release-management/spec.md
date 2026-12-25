# release-management Specification

## Purpose

TBD - created by archiving change release-versioning. Update Purpose after archive.

## Requirements

### Requirement: Every production deploy is a calendar-versioned release

Every production workflow run that deploys at least one surface SHALL be named
`vYYYY.MM.DD.N`, where the date is the run's UTC date and `N` is one more than the highest `N`
already tagged that day (starting at 1). Once every deploy job of the run has succeeded, the
deployed commit SHALL be tagged with that name and a GitHub Release SHALL be published for it with
generated notes and the release manifest attached. A run in which any deploy job fails SHALL NOT
create a tag. Production runs SHALL be serialized so that two runs cannot compute the same name.

#### Scenario: First release of the day

- **WHEN** a production deploy succeeds on 2026-10-13 and no `v2026.10.13.*` tag exists
- **THEN** the deployed commit is tagged `v2026.10.13.1` and a GitHub Release of that name exists

#### Scenario: A later release the same day

- **WHEN** `v2026.10.13.1` and `v2026.10.13.2` exist and another production deploy succeeds that day
- **THEN** it is tagged `v2026.10.13.3`

#### Scenario: A failed deploy is not a release

- **WHEN** the functions deploy of a production run fails
- **THEN** no tag is created for that run

### Requirement: A release records everything that is live

Each release SHALL produce a manifest, read from the platforms after deploying, that identifies
every live production surface: the Hosting version of the application and of the marketing site,
the revision serving each Cloud Run service of the API (`api`, `apiwork`, and each scheduled
sweep), the active Firestore and Storage rulesets, and the render image digest — together with the
release name, commit, environment, project and creation time. Each surface entry SHALL name the
release that deployed it, carried forward from the previous manifest when the surface did not
change. The manifest SHALL be stored in the project's releases bucket under its release name, the
bucket SHALL point at the live manifest, and the manifest SHALL hold no secret, configuration value
or personal data.

#### Scenario: A marketing-only release records the API too

- **WHEN** a production run deploys only the marketing site
- **THEN** its manifest names the new marketing Hosting version and the unchanged application
  Hosting version, API revisions and rulesets, each attributed to the release that deployed it

#### Scenario: The live release can be found without GitHub

- **WHEN** an operator reads the releases bucket's current pointer
- **THEN** it names the manifest of the release that is live

### Requirement: Every surface reports the release it was deployed in

A production deployment of the API SHALL report its release name in the health response. A
production build of the application SHALL carry its release name in a `cvgs-release` meta element.
Each Hosting release SHALL carry the release name as its message. Where no release name is
configured (local development, tests), the health response and the page SHALL be unchanged.

#### Scenario: The API names its release

- **WHEN** the deployed API built for `v2026.10.13.1` is asked for its health
- **THEN** the response includes `release: "v2026.10.13.1"`

#### Scenario: Local development is unaffected

- **WHEN** the API runs without a configured release
- **THEN** the health response is the same as before this change

### Requirement: A release can be restored in one action

An operator SHALL be able to restore a named release — or, by default, the release before the live
one — with one workflow dispatch that, before changing anything, verifies every artifact in the target manifest still exists and refuses to
proceed if any is missing. It SHALL then restore the application and marketing Hosting versions
first, the API services' traffic second, and the rulesets last; verify that every service routes all
traffic to the manifest's revision and that the API reports the target's API release; and record the
rollback (target, previous release, reason, actor, time). The operator SHALL be able to limit the
restore to the application surfaces or to the marketing site, and to preview the plan without
changing anything. A rollback SHALL NOT create a tag.

#### Scenario: Full rollback

- **WHEN** an operator rolls back from `v2026.10.13.2` to `v2026.10.13.1`
- **THEN** the application, marketing site, every API service and both rulesets serve exactly what
  `v2026.10.13.1`'s manifest names, and the current pointer names `v2026.10.13.1` with the release
  it was rolled back from

#### Scenario: Rolling back without naming a release

- **WHEN** `v2026.10.13.3` is live and an operator rolls back without naming a release
- **THEN** `v2026.10.13.2` is restored, and asking again after that restores `v2026.10.13.1`

#### Scenario: Every release says how to return to it

- **WHEN** a release is published
- **THEN** its notes link to the rollback workflow and give the command that restores it

#### Scenario: Missing artifact stops the rollback before it starts

- **WHEN** a revision named in the target manifest no longer exists
- **THEN** the rollback changes nothing and reports which artifact is missing

#### Scenario: Dry run

- **WHEN** an operator previews a rollback
- **THEN** the planned steps are reported in order and nothing is changed

### Requirement: A rollback freezes production deploys until lifted

A rollback SHALL freeze production deploys. While frozen, every production deploy job SHALL fail
before deploying and state the frozen release and reason. The freeze SHALL be lifted only by an
explicit dispatch that asks for it. After every production functions deploy, each API service SHALL
route all traffic to its newest revision, so a lifted freeze cannot leave traffic pinned to a
rolled-back revision.

#### Scenario: A merge after a rollback does not deploy

- **WHEN** a commit is pushed to `main` while production is frozen
- **THEN** the deploy jobs fail before deploying and name the freeze

#### Scenario: Lifting the freeze

- **WHEN** an operator dispatches the production workflow asking to lift the freeze
- **THEN** the freeze is removed, the deploy proceeds, and every API service routes to its newest
  revision

### Requirement: Releases remain restorable or rebuildable

A previous release SHALL be restorable in place while its artifacts exist. In production, the
container images of the live API revisions and of the five deploys before them SHALL be retained,
and older images SHALL NOT be kept beyond the platform's one-day cleanup. A rollback's preflight
SHALL verify that each target revision's image still exists, not only the revision. Each production
release SHALL warn when the retention rule is missing. When a release's artifacts are gone, the
production workflow SHALL accept a release tag to deploy, which runs the normal checks and deploys
that commit as a new release.

#### Scenario: The previous five releases are always ready

- **WHEN** production has deployed seven releases, each a week apart
- **THEN** the latest release and the five before it can be restored in place, and the oldest one is
  refused before anything changes, pointing at the rebuild path

#### Scenario: A deleted image is caught before anything moves

- **WHEN** a target revision exists but its image has been deleted
- **THEN** the rollback changes nothing and reports that revision as missing

#### Scenario: Rebuilding an old release

- **WHEN** an operator dispatches the production workflow with `ref: v2026.09.01.1`
- **THEN** that commit is checked, deployed and released under a new release name

### Requirement: Consecutive releases stay compatible

A release SHALL serve the previous release's application, SHALL read stored documents written by
the next release, and SHALL change security rules and indexes additively. Stored documents SHALL
be parsed so that a field the reading release does not know is ignored, not rejected.

#### Scenario: A newer field does not break an older release

- **WHEN** a stored run carries a field added by a later release
- **THEN** the earlier release reads the run successfully
