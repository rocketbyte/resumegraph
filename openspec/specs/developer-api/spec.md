# developer-api Specification

## Purpose

TBD - created by archiving change developer-api-v1. Update Purpose after archive.

## Requirements

### Requirement: The API is offered as a versioned surface under /v1

The system SHALL serve a public API under the `/v1` path that mounts the same route handlers as the
web application for the resources its OpenAPI document lists, and SHALL NOT mount account, billing,
guest, intake, tailoring or account-deletion routes there. A behaviour SHALL NOT differ between the
web application's routes and `/v1` except in authentication, the scopes held and the error format.

#### Scenario: The same application through both doors

- **WHEN** an application is created through `/v1` with an API key
- **THEN** the web application shows it exactly as if it had been created there

#### Scenario: Account routes are not public

- **WHEN** a key calls a deletion or billing path under `/v1`
- **THEN** the response is not found

### Requirement: API keys are created by the account holder and stored only as a keyed hash

The account holder SHALL be able to create, list, and revoke API keys from the web application,
after a recent sign-in. A key SHALL be at least 256 bits of randomness with a recognisable prefix,
SHALL be shown in full only once, and SHALL be stored only as an HMAC under a server-side secret. A
key SHALL have a name, one or more scopes, and optionally an expiry. An account SHALL hold at most
ten active keys. A key SHALL NOT be able to create, list or revoke keys. Revoked, expired and
unknown keys SHALL receive the same unauthorized response.

#### Scenario: Creating a key

- **WHEN** the account holder creates a key with the applications read scope
- **THEN** the full key is shown once, and afterwards only its prefix and last four characters are
  shown

#### Scenario: A revoked key

- **WHEN** a revoked key calls the API
- **THEN** the response is the same unauthorized response as for a key that never existed

#### Scenario: A key cannot mint keys

- **WHEN** a request authenticated by an API key tries to create a key
- **THEN** it is refused

### Requirement: API access is included in paid plans only

The system SHALL allow creating and using API keys only for an account whose enforced plan is a paid
subscription plan. An account on the free plan, including one holding one-time credits, SHALL be
refused when creating a key, and every `/v1` request made with a key of an account that no longer
holds a paid plan SHALL be refused as requiring a plan. Such keys SHALL be kept, and SHALL work again
when the account returns to a paid plan. The plan SHALL be the one the system enforces, never one the
request asserts. The plan catalog SHALL list the developer API on the paid plans and not on the free
plan.

#### Scenario: A free account cannot create a key

- **WHEN** an account on the free plan asks to create an API key
- **THEN** the request is refused as requiring a paid plan and no key is created

#### Scenario: A lapsed subscription

- **WHEN** a paid subscription ends and its account's key calls `/v1`
- **THEN** the request is refused as requiring a plan, and the key still exists

#### Scenario: Resubscribing

- **WHEN** that account subscribes again and the same key calls `/v1`
- **THEN** the request is served

### Requirement: Every public route requires a declared scope and denies by default

Every route under `/v1` SHALL declare the scope it requires, and a request whose key lacks it SHALL
be refused as having insufficient scope, naming the scope required. A route without a declared
scope SHALL NOT be reachable. The owner of every request SHALL be the key's account; no path, query
or body value SHALL select another account, and another account's resource SHALL be reported as not
found.

#### Scenario: A read-only key writes

- **WHEN** a key holding only `applications:read` creates an application
- **THEN** the request is refused as having insufficient scope and names `applications:write`

#### Scenario: Another account's application by id

- **WHEN** a key requests an application id owned by another account
- **THEN** the response is the same not-found response as for an id that does not exist

### Requirement: The contract is described by a generated OpenAPI document

The system SHALL serve an OpenAPI 3.1 document at `/v1/openapi.json`, generated from the same
route table and schemas that serve and validate the routes, listing every `/v1` route with its
scope, request, responses and error codes. The document's version SHALL follow semantic versioning,
and continuous integration SHALL fail a change that alters it incompatibly without a new major
version.

#### Scenario: The document matches the router

- **WHEN** the test suite compares the `/v1` routes with the OpenAPI document
- **THEN** every route is documented and every documented route exists

#### Scenario: A breaking change

- **WHEN** a change removes a response field from a `/v1` route without a major version
- **THEN** continuous integration fails

### Requirement: Errors, pagination and concurrency follow published standards

Errors under `/v1` SHALL be RFC 9457 problem details carrying a stable `code` and the request id, and
SHALL NOT echo request input. List routes SHALL page by an opaque cursor with at most 200 items per
page. Input SHALL be validated strictly and unknown fields refused. Writes to a versioned resource
SHALL use `ETag` and `If-Match`. Every response SHALL carry a request id, echoing the caller's when
one was sent.

#### Scenario: An invalid request

- **WHEN** a key creates an application without a company
- **THEN** the response is a problem document with code `invalid_request`, the failing path, and a
  request id

#### Scenario: An unknown field

- **WHEN** a request body carries a field the schema does not define
- **THEN** it is refused as invalid

### Requirement: Creating requests can be retried safely

A `POST` under `/v1` SHALL accept an `Idempotency-Key`. A repeat with the same key and the same
request within 24 hours SHALL return the original response, marked as replayed, without repeating
the effect. The same key with a different request SHALL be refused. A repeat while the first is
still in progress SHALL be refused as in progress. Idempotency records SHALL expire after 24 hours.

#### Scenario: A retried create

- **WHEN** a client retries a create with the same idempotency key after a timeout
- **THEN** one application exists and both responses carry it

#### Scenario: A reused key with another body

- **WHEN** the same idempotency key is sent with a different body
- **THEN** the request is refused and nothing is created

### Requirement: Usage is limited per key and the limits are visible

Requests under `/v1` SHALL be rate limited per key at 120 reads and 30 writes per minute by default,
configurable by the operator, in addition to the account's existing limits, and every response SHALL state the policy and the remaining
allowance in rate-limit headers. A request over the limit SHALL be refused with a retry interval.

#### Scenario: Over the limit

- **WHEN** a key exceeds its write limit
- **THEN** the response is a rate-limit problem with a `Retry-After` header

### Requirement: Keys are secrets the system never exposes

The system SHALL NOT log, trace, store in plain form or include in an error report any API key, and
SHALL NOT send a key identifier outside the runtime. `/v1` SHALL send no CORS headers and SHALL send
`Cache-Control: no-store`. Account deletion SHALL revoke and erase the account's keys before any
other data, and SHALL erase its idempotency records. Both stores SHALL be declared in the data
inventory before they are written.

#### Scenario: A browser calls /v1

- **WHEN** a browser page on another origin calls `/v1` with a key
- **THEN** the response carries no CORS headers

#### Scenario: Deleting an account with keys

- **WHEN** an account with active keys is deleted
- **THEN** its keys stop working before any of its data is erased
