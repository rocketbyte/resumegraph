# product-analytics Specification

## Purpose

TBD - created by archiving change cookieless-analytics. Update Purpose after archive.

## Requirements

### Requirement: Visits are counted without cookies or identifiers

The marketing site and the application SHALL count page views with a cookieless analytics service
that keeps no personal data. No cookie SHALL be set for analytics, and no account id, email
address or user content SHALL be sent to it.

#### Scenario: A visit sets no cookie

- **WHEN** a visitor loads any marketing page or the application
- **THEN** analytics sets no cookie and sends no account id, email or content

### Requirement: Analytics runs in production only, and honours Do Not Track

The analytics tag SHALL be limited to the production hostnames, so development and preview deploys
record nothing, and SHALL record nothing for a browser that sends Do Not Track.

#### Scenario: A preview deploy is not counted

- **WHEN** a page is loaded from a host other than `resumegraph.io` or `app.resumegraph.io`
- **THEN** no event is sent

#### Scenario: Do Not Track is honoured

- **WHEN** the browser asks sites not to track it
- **THEN** no event is sent

### Requirement: Application events are scrubbed before sending

Before any application event is sent, its page address and referrer SHALL have document ids in the
path replaced by a placeholder and every query parameter removed except campaign tags (`utm_*`,
`from`).

#### Scenario: A document id is not sent

- **WHEN** the visitor views `/resumes/<id>/editor`
- **THEN** the address sent is `/resumes/:id/editor`

#### Scenario: A payment token is not sent

- **WHEN** the visitor returns from the payment provider to `/checkout?token=…`
- **THEN** the address sent is `/checkout`

### Requirement: Three steps of the funnel are named

The application SHALL record `signed-up` when an account is created (by email, or by a first Google
sign-in), `checkout-started` when a checkout starts, and `purchased` only when a payment is
confirmed and applied.

#### Scenario: A returning Google user is not a sign-up

- **WHEN** an existing account signs in with Google
- **THEN** no `signed-up` event is recorded

### Requirement: Analytics is disclosed and bounded

The privacy policy SHALL name the analytics service, what it receives, where it is hosted, how long
it keeps data and that Do Not Track is honoured, in every language. The marketing site's CSP SHALL
admit only the analytics script host and endpoint as third parties.

#### Scenario: No other third party appears

- **WHEN** a marketing page is checked for external hosts
- **THEN** the analytics script host is the only one
