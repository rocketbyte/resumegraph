## MODIFIED Requirements

### Requirement: Hosting serves the SPA without proxying the stream

The Firebase configuration SHALL serve `apps/web`'s build output through Firebase Hosting, and
its rewrites MUST NOT route the streaming answers path through Hosting (which caps proxied
requests at 60 seconds). The streaming endpoint is reached on the function's direct URL.

The application target SHALL declare an **explicit cache policy** rather than relying on the
platform default:

- Build artifacts whose file name carries a content hash SHALL be served as immutable and
  long-lived, since their name changes whenever their content does.
- The entry document SHALL be revalidated on every load, so that a deployment is visible to a
  returning visitor immediately and the entry document can never name build artifacts that the
  current deployment no longer serves.

#### Scenario: Static SPA is served by Hosting

- **WHEN** the Hosting configuration is inspected
- **THEN** it points at `apps/web`'s build output directory for static serving

#### Scenario: Streaming path bypasses Hosting

- **WHEN** the Hosting rewrites are inspected
- **THEN** no rewrite proxies the long-running streaming answers request through Hosting

#### Scenario: Content-hashed assets are cached immutably

- **WHEN** a content-hashed build artifact is requested
- **THEN** it is served with a long-lived immutable cache directive

#### Scenario: The entry document is revalidated

- **WHEN** the entry document is requested
- **THEN** it is served with a directive requiring revalidation before reuse

#### Scenario: A deployment is visible immediately

- **WHEN** a new version is deployed and a returning visitor loads the application
- **THEN** they receive the newly deployed entry document rather than a cached earlier one
