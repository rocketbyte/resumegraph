## ADDED Requirements

### Requirement: Cloud Functions v2 target for the API

The workspace SHALL expose `apps/api` as a single Cloud Functions v2 HTTPS function that serves
the entire Hono `app`, configured with a timeout that comfortably exceeds the 60–120s writer
(at least 600 seconds, up to the 60-minute ceiling) and with response streaming enabled. The
function MUST reuse the one Hono `app` definition rather than a forked handler.

#### Scenario: The API is served by one function

- **WHEN** the Firebase configuration is inspected
- **THEN** a single HTTPS function serves the Hono `app`, and its configured timeout is at least
  600 seconds

#### Scenario: The same app powers local, emulator, and deploy

- **WHEN** the app is run via local `serve`, via the emulator, and via the function entry
- **THEN** all three use the same exported Hono `app` with no duplicated route definitions

### Requirement: Hosting serves the SPA without proxying the stream

The Firebase configuration SHALL serve `apps/web`'s build output through Firebase Hosting, and
its rewrites MUST NOT route the streaming answers path through Hosting (which caps proxied
requests at 60 seconds). The streaming endpoint is reached on the function's direct URL.

#### Scenario: Static SPA is served by Hosting

- **WHEN** the Hosting configuration is inspected
- **THEN** it points at `apps/web`'s build output directory for static serving

#### Scenario: Streaming path bypasses Hosting

- **WHEN** the Hosting rewrites are inspected
- **THEN** no rewrite proxies the long-running streaming answers request through Hosting

### Requirement: Admin SDK initialized once behind injectable accessors

`apps/api` SHALL initialize the Firebase Admin SDK exactly once and expose injectable accessors
for the app, Firestore, Auth, and Storage. The initialization MUST target the local emulators
when their env hosts are set and the runtime service account otherwise, through the same code
path. No Firebase Admin type SHALL escape `apps/api` into `libs/core` or `libs/agents`.

#### Scenario: Single initialization

- **WHEN** the accessors are used more than once
- **THEN** the Admin app is initialized only once (a singleton), not per call

#### Scenario: Emulator vs production selected by env

- **WHEN** the Firestore/Auth/Storage emulator host env vars are set
- **THEN** the accessors talk to the emulators without any code change

#### Scenario: Framework stays out of the domain layer

- **WHEN** `libs/core` and `libs/agents` sources are inspected
- **THEN** neither imports `firebase-admin` or `firebase-functions`

### Requirement: Owner-scoped security rules by default

The Firestore and Cloud Storage security rules SHALL deny access by default and provide an
owner-scoping helper keyed on the authenticated user, so records and blobs added by later
changes are never world-readable.

#### Scenario: Default deny

- **WHEN** an unauthenticated request targets a path with no explicit allow rule
- **THEN** the rules deny it

#### Scenario: Owner scoping helper exists

- **WHEN** the rules are inspected
- **THEN** they expose an owner check keyed on the authenticated user's id for later
  per-collection rules to use

### Requirement: Monorepo libraries bundle into one function artifact

Building `apps/api` for deploy SHALL produce a single self-contained function artifact that
includes the workspace libraries it imports (`@cvgs/core`, and later `@cvgs/agents`) with a
pruned lockfile, so the deployed function has no unresolved workspace dependencies.

#### Scenario: Workspace deps are bundled, not dangling

- **WHEN** `apps/api` is built for deploy
- **THEN** the artifact contains the imported workspace libraries and a pruned lockfile with no
  unresolved `@cvgs/*` references
