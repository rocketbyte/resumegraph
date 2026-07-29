## MODIFIED Requirements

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

## ADDED Requirements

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
