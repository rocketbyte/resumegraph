# developer-api-v1

## Why

The tracker (#122–#129) and the documents behind it are reached today through routes shaped for one
client — the product's own web app, signed in with a Firebase session and an App Check token. To
sell the platform to developers (job boards, career coaches, bootcamps, HR tools, a candidate's own
scripts), the same capabilities need a **published, versioned, key-authenticated contract**: one a
developer can read in an OpenAPI document, call from a server, and trust not to break under them.

`release-versioning` (#120) recorded the rules this change must follow (its D10) and named this
change as the one that makes them requirements: `/v1` URLs, a SemVer OpenAPI document checked for
breaking changes in CI, and `Deprecation`/`Sunset` headers when `/v2` arrives.

## What Changes

- **A `/v1` surface** on the existing API, mounting the **same route handlers** the web app uses —
  one implementation, two front doors. The web app keeps its session auth; `/v1` authenticates by
  API key only. No behaviour exists on one door and not the other, except what a scope withholds.
- **API keys, created by the account holder** in Settings → Developer: named, scoped, optionally
  expiring, shown **once** (`rg_live_` + 32 random bytes, base62), stored only as an HMAC with a
  server-side pepper, listed by prefix and last four characters with their last use, revocable at
  once. At most 10 active keys per account.
- **Scopes, deny by default.** Every `/v1` route declares the scope it needs, checked before the
  handler runs: `applications:read`, `applications:write`, `schedule:read`, `schedule:write`,
  `reminders:read`, `reminders:write`, `documents:read`, `insights:read`. A route without a declared
  scope is not reachable — a test enumerates the router and fails on one.
- **A contract a developer can rely on:**
  - **OpenAPI 3.1**, generated from the same Zod schemas that validate the routes, served at
    `GET /v1/openapi.json` and rendered as reference docs; `info.version` is SemVer and CI diffs it
    against the last published document, failing a breaking change that does not bump the major.
  - **Errors as RFC 9457 problem details** (`application/problem+json`: `type`, `title`, `status`,
    `code`, `detail`, `request_id`), with the stable `code`s the web app already receives.
  - **Cursor pagination** (`limit` ≤ 200, opaque `cursor`, `next_cursor`), **strict input** (unknown
    fields refused), **ETag / If-Match** concurrency (#122), and **`Idempotency-Key`** on every
    `POST` (replayed for 24 hours; the same key with a different body is refused).
  - **Rate limits per key** with `RateLimit-Policy` / `RateLimit` headers and `Retry-After` on
    `429`, on top of the existing per-account limits.
  - **`X-Request-Id`** on every response, echoed when the caller sent one.
- **Security to the OWASP API Security Top 10 (2023)**, each item mapped to a control and a test
  (design §Security).
- **Developer settings**: create, scope, rotate and revoke keys; see each key's last use; a link to
  the reference docs.

## Capabilities

### New Capabilities

- `developer-api`: the versioned, key-authenticated public API — keys, scopes, the contract
  (OpenAPI, errors, pagination, idempotency, concurrency, rate limits) and its security controls.

### Modified Capabilities

None. The resources are the existing capabilities' routes; their behaviour is unchanged.

## Impact

- `libs/core`: `api-key.ts` (key format, scopes, `ApiKeySchema`), `problem.ts` (problem details),
  `ApiKeyStore` and `IdempotencyStore` ports, `DATA_INVENTORY` entries, `hasApiAccess(plan)` and
  "Developer API" in the paid plans' `includes`.
- `apps/api`: `v1/` — the key authenticator (owner resolver for `/v1`), `requireScope`, the problem
  details error mapper, idempotency and per-key rate-limit middleware, `/v1/openapi.json`; route
  modules gain scope declarations and are mounted under both doors.
  `adapters/firestore-api-key-store.ts` and `adapters/firestore-idempotency-store.ts` (**owner** of
  both adapters). `CVGS_API_KEY_PEPPER` secret.
- `apps/web`: Settings → Developer (keys, scopes, show-once dialog, revoke).
- `apps/marketing`: a static API reference page rendered from the OpenAPI document at build time.
- CI: OpenAPI generation and a breaking-change diff (oasdiff) against the last published document.
- **PII.** A key reads the account's own data — applications, notes, salary, documents. Only the
  account holder can create one, every key is scoped, and nothing about another account is
  reachable through any key. Key records hold a name, scopes, an HMAC, a prefix and timestamps; the
  key itself is never stored, logged or traced (a span carries the key's id prefix only inside the
  runtime, never sent to Sentry — the uid stays the only identifier that leaves). Idempotency
  records hold the response for 24 hours under a TTL, then expire. Both stores are erased on account
  deletion and listed (without hashes or bodies) in the data export.
- **LLM spend: zero in v1.** No billable endpoint is exposed (see Non-goals).

## Decisions

1. **API access is a paid-plan feature.** An account whose enforced plan is a paid subscription
   (`pro`, or the retired `starter` still held by existing subscribers) can create and use keys. A
   Free account — including one holding one-time credits — cannot. The tracker itself stays free in
   the app; the API is what is sold. The plan catalog lists "Developer API" on the paid plans only.
2. **Rate limits per key: 120 reads and 30 writes per minute**, the same on every paid plan,
   env-overridable like the existing limits.

## Non-goals

- **Billable endpoints** (tailoring, cover letters, translation) over the API. They need an
  asynchronous job model (`202` + polling or webhooks) and per-request metering visible to the
  caller; that is `developer-api-tailoring`, a later change.
- **OAuth for third-party apps** acting for other users. v1 keys are personal: the account holder
  calls the API for their own account.
- **Webhooks** (stage changed, interview scheduled). A later change, with signed deliveries.
- **An SDK package.** The OpenAPI document is the contract; an SDK generated from it is a follow-up.
- Browser use of keys. `/v1` sends no CORS headers: a key in a browser is a key in public.
