## ADDED Requirements

### Requirement: The render service is a separately deployed, private compute surface

The document renderer SHALL be deployed as its own service, independent of the API function: it
SHALL build, deploy, and scale on its own, and deploying it SHALL NOT require redeploying the API.

The service SHALL scale to zero when idle, so an unused renderer costs nothing.

The service SHALL NOT be publicly invokable. It SHALL admit only the API's service identity, and
that identity SHALL be the only principal granted permission to invoke it.

The API SHALL learn the service's location as **non-secret runtime configuration**, and SHALL
refuse to claim it can export when that configuration is absent rather than failing at the moment a
candidate asks for a file.

#### Scenario: The renderer deploys independently

- **WHEN** the render service is deployed
- **THEN** the API's deployed artifact is unchanged, and the reverse also holds

#### Scenario: The renderer is not publicly invokable

- **WHEN** the render service is invoked without the API's service identity
- **THEN** the invocation is refused

#### Scenario: The renderer costs nothing when idle

- **WHEN** no export has been requested for some time
- **THEN** the service runs no instance

#### Scenario: Missing configuration is refused up front

- **WHEN** the API starts without the render service's location configured
- **THEN** it reports the missing configuration rather than presenting export as available

### Requirement: Rendered artifacts have their own private storage location with a lifecycle

Rendered documents SHALL be stored in a **private** location, separate from the résumé originals,
under a prefix scoped to the owning account.

That location SHALL carry a lifecycle rule that removes artifacts after their retention limit
without requiring anything to run, so an artifact cannot outlive its retention because a job did
not execute.

No object in that location SHALL be publicly readable.

#### Scenario: Artifacts are stored privately, scoped to their owner

- **WHEN** a rendered artifact is stored
- **THEN** it is written under a prefix scoped to the owning account, and is not publicly readable

#### Scenario: Expiry does not depend on a job

- **WHEN** the storage configuration is inspected
- **THEN** the rendered-artifact location carries a lifecycle rule that expires objects on its own
