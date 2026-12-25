# firebase-project Specification

## Purpose

TBD - created by archiving change firebase-platform. Update Purpose after archive.

## Requirements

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
includes the workspace libraries it imports (`@resumegraph/core`, `@resumegraph/agents`) with a pruned
lockfile, so the deployed function has no unresolved workspace dependencies.

The deploy hook SHALL invoke the target that produces that artifact. A hook that runs only the
compile step ships a directory with no dependency manifest, and the function fails on its first
module resolution — the artifact mechanism existing is not sufficient if nothing calls it.

#### Scenario: Workspace deps are bundled, not dangling

- **WHEN** `apps/api` is built for deploy
- **THEN** the artifact contains the imported workspace libraries and a pruned lockfile with no
  unresolved `@resumegraph/*` references

#### Scenario: The deploy hook produces a runnable artifact

- **WHEN** the configured predeploy command completes
- **THEN** the functions source directory contains a dependency manifest and the workspace
  modules, not just compiled JavaScript

### Requirement: Runtime credentials reach the deployed function

The deployed API SHALL receive its credentials from Cloud Functions v2 secrets bound to the
function, so their values are delivered from Secret Manager at runtime. This covers the
Anthropic API key and the **payment provider's client id, client secret, and webhook id**.
Credentials MUST NOT depend on an env file inside the functions source directory, because that
directory is a generated build artifact and any file placed in it is destroyed by the next build.

Adapters SHALL resolve credentials **lazily, at call time**, never captured at module load.
Functions v2 executes module load during deploy-time discovery, when no secret is bound; a key
read at construction is captured as `undefined` and the deployed function fails on every request
while appearing to deploy cleanly.

#### Scenario: The key is not captured during deploy-time discovery

- **WHEN** the composition root is loaded with no credential present in the environment
- **THEN** construction succeeds and no credential value is captured

#### Scenario: The key is read when a call is made

- **WHEN** the adapter issues a request after the environment supplies the credential
- **THEN** it uses the value present at call time

#### Scenario: Missing payment credentials disable purchase, not the API

- **WHEN** the API runs with no payment provider credentials configured
- **THEN** the API serves every other route normally and purchase routes report that payment is
  unavailable, rather than the process failing to start

### Requirement: Non-secret runtime configuration reaches the deployed function

Non-secret runtime configuration SHALL have a defined path into the deployed function that survives
the build, by being copied into the functions source directory as part of the packaging target
rather than committed inside it. That configuration comprises the CORS origin, the model tiers, the
auth and store mode, the observability destination, deployment environment, release, and trace
sample rate, and the **payment provider environment and its plan-identifier mapping**.

The payment provider environment SHALL default to the provider's test environment, so a deployment
that omits it cannot transact against a live merchant account.

Continuous deployment SHALL supply the deployment environment to **both** runtime surfaces: the
production environment for deploys of the main branch, and the non-production environment for every
other deploy, including ephemeral preview deployments. It SHALL supply the released commit as the
release identifier.

#### Scenario: Config survives a rebuild

- **WHEN** the packaging target runs after a clean build
- **THEN** the configured non-secret runtime values are present in the artifact

#### Scenario: Production deploys declare the production environment

- **WHEN** continuous deployment publishes from the main branch
- **THEN** both the API artifact and the browser bundle are built with the production environment
  and the released commit

#### Scenario: Preview deploys declare the non-production environment

- **WHEN** continuous deployment publishes an ephemeral preview
- **THEN** the browser bundle is built with the non-production environment, so preview traffic is
  not recorded as production

#### Scenario: An unset payment environment is the test environment

- **WHEN** the API runs with no payment provider environment configured
- **THEN** it targets the provider's test environment

### Requirement: CORS is origin-pinned outside development

The API SHALL serve a wildcard CORS origin only when running in an explicit development mode.
Outside development, it SHALL use the configured origins, and when none is configured it SHALL
report the misconfiguration rather than silently serving `*` from a deployed origin.

The configuration SHALL accept **one or more** origins. A request SHALL be served when its origin
matches any configured entry, and SHALL be refused when it matches none. Where the deployment
widens the policy to the preview channels of a Hosting site, that widening SHALL derive from
**each** Hosting-style entry, so that configuring a custom primary domain alongside the Hosting
site does not withdraw preview access.

The allowed request headers SHALL include the **distributed-trace context headers**, so that a
browser propagating trace context to the API passes preflight. Omitting them does not degrade
tracing — it fails every cross-origin API call.

#### Scenario: Wildcard is confined to dev

- **WHEN** the app is created without a configured CORS origin and without a dev-mode flag
- **THEN** the wildcard origin is not used and the misconfiguration is reported

#### Scenario: Configured origin is honored

- **WHEN** a CORS origin is configured
- **THEN** the app serves that origin in every mode

#### Scenario: Any configured origin is honored

- **WHEN** several origins are configured and a request arrives from one of them
- **THEN** that origin is served

#### Scenario: An unlisted origin is refused

- **WHEN** a request arrives from an origin that is not configured and is not a preview channel of
  a configured Hosting site
- **THEN** no allow-origin is served

#### Scenario: Previews survive a custom primary domain

- **WHEN** a custom domain is configured alongside the Hosting site and a request arrives from a
  preview channel of that site
- **THEN** the preview origin is served

#### Scenario: Trace context passes preflight

- **WHEN** the browser preflights a request declaring the trace context headers
- **THEN** those headers are among the allowed request headers and the request proceeds

### Requirement: Marketing and application are hosted as separate targets

Hosting SHALL serve the commercial site and the application as **two independent targets**, each
with its own build output and its own origin: the commercial site at the apex domain and the
application at its own subdomain. Deploying one SHALL NOT require rebuilding or redeploying the
other, and continuous deployment SHALL publish both.

The application's origin SHALL be allowed by the API's CORS configuration and SHALL be present in
the authentication provider's authorized domains, or the application is unreachable from it.

#### Scenario: Each surface deploys independently

- **WHEN** the commercial site is deployed
- **THEN** the application's deployed artifact is unchanged, and the reverse also holds

#### Scenario: The application's origin is allowed by the API

- **WHEN** the application calls the API from its own subdomain
- **THEN** the request passes the CORS policy

#### Scenario: Sign-in works on the application's domain

- **WHEN** a user signs in on the application's subdomain
- **THEN** the authentication provider accepts that domain as authorized

### Requirement: The payment webhook has a stable public destination

The deployment SHALL expose the payment webhook route at a stable URL that the payment provider can
reach without a session, and that does not change between deploys of the same environment, so a
webhook registered once at the provider keeps working.

Preview deployments SHALL NOT register or receive production payment notifications.

#### Scenario: The webhook URL survives a redeploy

- **WHEN** the API is redeployed to the same environment
- **THEN** the payment webhook remains reachable at the same URL

#### Scenario: The webhook is reachable without a session

- **WHEN** the payment provider posts a notification with no session credential
- **THEN** the request reaches the webhook route

#### Scenario: Previews do not take live notifications

- **WHEN** an ephemeral preview is deployed
- **THEN** it is not registered as a destination for the live merchant account's notifications

### Requirement: The application origin is excluded from search indexes

The application's hosting target SHALL send a response header excluding every path from search
indexes. The application rewrites all paths to a single client-rendered shell, so every URL returns
a success response carrying the same empty document; without this, the origin offers an unbounded
supply of identical thin pages under the product's brand.

The exclusion SHALL be a response header rather than a rule in `robots.txt`, and crawling SHALL
remain permitted, because a crawler must be able to fetch a URL in order to observe the header.
Disallowing the paths instead would conceal it while permitting the URLs to be indexed without
their content.

#### Scenario: Every path on the application origin is excluded

- **WHEN** any path on the application origin is requested
- **THEN** the response carries a header excluding it from indexing

#### Scenario: Crawling remains permitted so the header is observed

- **WHEN** the application origin's crawl directives are read
- **THEN** they permit fetching, so the exclusion header can be seen
