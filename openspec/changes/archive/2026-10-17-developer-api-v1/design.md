# developer-api-v1 — Design

## One implementation, two front doors

```
                 ┌─ /…   session door: Firebase ID token + App Check + CORS(app origin)
route modules ───┤        owner = token uid, all scopes, errors as { error: code }
(applications,   └─ /v1… key door: Authorization: Bearer rg_live_…, no CORS, no App Check
 schedule, …)             owner = key's account, the key's scopes, errors as problem+json
```

Each route module is a function of its deps returning a `Hono` app (as today). `createApp` mounts
it at `/` with the session middleware and at `/v1` with the key middleware. The only per-door
differences are **who the owner is**, **which scopes they hold**, and **how errors are written** —
all three resolved in middleware, so a handler never knows which door it was called through and the
two cannot drift. A handler declares its scope with `requireScope('applications:write')`; on the
session door it is satisfied by construction.

`/v1` mounts only resources listed in the OpenAPI document: applications (+ activity, notes, stage,
archive, documents links, submission), interviews, schedule, reminders, up-next, insights, and
read-only documents (resume and letter summaries, a resume's structured object, PDF export).
Account, billing, guest, intake, tailoring and deletion routes are **not** mounted under `/v1`.

## Keys

```
rg_live_7Gq2…(43 chars base62 of 32 random bytes)
└─prefix ─┘└─ secret ────────────────────────────┘   shown once
stored:  api_keys/{key_id} { owner_id, name, scopes[], hmac, prefix: "rg_live_7Gq2", last4,
                             created_at, expires_at?, revoked_at?, last_used_at? }
```

- `hmac = HMAC-SHA256(pepper, secret)`, compared in constant time. A pepper (Secret Manager,
  `CVGS_API_KEY_PEPPER`) means a copy of the database alone cannot test guesses.
- Lookup is by `hmac` (indexed), so verification is one read. `last_used_at` is written at most once
  per 10 minutes per key.
- Revoked, expired or unknown keys get the same `401` problem. Account deletion revokes and erases
  every key first, before any other eraser, so no key outlives its account's data.
- A key cannot create keys: the key-management routes are on the session door only and require a
  recent sign-in (`ReauthenticationRequiredError`), as account deletion does.
- Secret scanning: the `rg_live_` prefix is registered with GitHub secret scanning partner format
  (a follow-up task once the format is public).

## Who may use the API

API access follows the **enforced plan** — the one the meter already reads (`usageView`), never a
client claim. `hasApiAccess(plan)` in `libs/core` is the single definition: true for `pro` and the
retired `starter`, false for `free` (credits do not change the plan).

- **Creating a key** on a plan without access: `403 { error: "plan_required" }`; Settings →
  Developer shows the paid plans instead of the create button.
- **Using a key** after the subscription ends: `403` problem `plan_required` on every `/v1` request.
  Keys are **kept, not deleted** — resubscribing makes them work again, so a lapsed card does not
  break an integration permanently. The check runs after authentication and before scope, so a
  key's validity is never disclosed to a request that fails it.
- The plan is read once per request through the existing cached usage view; no extra write.

## Scopes

| Scope                  | Grants                                                                |
| ---------------------- | --------------------------------------------------------------------- |
| `applications:read`    | list/get applications, activity, document links                       |
| `applications:write`   | create, edit, stage, archive, delete, notes, links, submission        |
| `schedule:read/write`  | interview rounds, the schedule, `.ics`                                |
| `reminders:read/write` | reminders, suggestions, up next                                       |
| `documents:read`       | resume and letter summaries, a resume's structured object, PDF export |
| `insights:read`        | insights                                                              |

Deny by default: `requireScope` is mandatory on every `/v1` route, and `v1/routes.spec.ts`
enumerates `app.routes` under `/v1` and fails on any route that has no scope or is missing from the
OpenAPI document.

## The contract

- **OpenAPI 3.1** built by `v1/openapi.ts` from a route table (`method`, `path`, `scope`, request
  and response Zod schemas, error codes) — the same table that mounts the routes, so the document
  cannot list a route that does not exist or omit one that does. Schemas go through
  `z.toJSONSchema`. `info.version` starts at `1.0.0`.
- **Problem details**: `{ type: "https://<docs>/errors/<code>", title, status, code, detail?,
request_id }`; validation failures add `errors: [{ path, message }]` (no echo of the input).
- **Status codes**: `200/201/204`, `400 invalid_request`, `401 unauthorized`, `403 insufficient_scope`
  (with the scope needed), `404 not_found`, `409 limit_reached`, `412 version_conflict`,
  `422 idempotency_key_reused`, `428 precondition_required`, `429 rate_limited`, `5xx` with
  `request_id` and the Sentry reference.
- **Idempotency**: `Idempotency-Key` (1–255 printable chars) on `POST`; stored as
  `idempotency_keys/{hash(owner, key)}` with a request fingerprint (method, path, SHA-256 of the
  body) and the response status and body, TTL 24 h. A replay returns the stored response with
  `Idempotent-Replayed: true`; a concurrent duplicate gets `409 request_in_progress`.
- **Rate limits** (decided): per key, **120 reads and 30 writes per minute**, the same on every paid
  plan, in the existing rate limiter (`api:<key_id>:read|write`), overridable by
  `CVGS_API_READS_PER_MINUTE` / `CVGS_API_WRITES_PER_MINUTE`. Every response carries
  `RateLimit-Policy: 120;w=60` (or `30;w=60` for a write) and `RateLimit: limit=…, remaining=…,
reset=…`.
- **Versioning**: as `release-versioning` D10 — breaking changes only in `/v2`, deprecation by
  header with a stated sunset; additive fields are not breaking, so clients must ignore unknown
  response fields (stated in the docs).

## Security — OWASP API Security Top 10 (2023)

| Risk                                     | Control                                                                                  | Test                                         |
| ---------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------- |
| API1 Broken object level authorization   | owner comes only from the key; every store call is owner-scoped; foreign id → same `404` | every `/v1` route with another account's id  |
| API2 Broken authentication               | 256-bit keys, HMAC + pepper, constant-time compare, expiry, revoke, no keys in URLs      | revoked/expired/unknown identical `401`      |
| API3 Broken object property level auth.  | `.strict()` input schemas; responses are explicit projections (no `owner_id`, no hashes) | unknown field refused; response schema parse |
| API4 Unrestricted resource consumption   | 1 MB bodies, page cap 200, per-key and per-account limits, record caps                   | limit headers; 429                           |
| API5 Broken function level authorization | scopes deny by default; key management on the session door only                          | route enumeration; key cannot mint keys      |
| API6 Sensitive business flows            | no billable endpoint in v1                                                               | `/v1` route table has no metered route       |
| API7 SSRF                                | no endpoint fetches a URL (posting links are stored, never fetched)                      | —                                            |
| API8 Security misconfiguration           | no CORS on `/v1`, `secureHeaders`, HSTS, `Cache-Control: no-store`, generic 5xx bodies   | header assertions                            |
| API9 Improper inventory management       | the OpenAPI document is generated from the route table; CI diff                          | doc ↔ router equality                        |
| API10 Unsafe consumption of APIs         | no third-party API is called on a `/v1` request                                          | —                                            |

Logging: requests are logged with method, route pattern, status, latency, key id and uid — never
the key, a body or a query string value.

## Developer settings

```
Developer                                                      [Create API key]
 Name           Key               Scopes                    Last used     Expires
 Zapier sync    rg_live_7Gq2…a9F2 applications:read, …      3 min ago     —        [Revoke]
 Reference docs →
```

Create: name, scopes (checkboxes, read-only preselected), expiry (never / 30 / 90 / 365 days) →
show-once dialog with Copy and a warning. Re-authentication is asked before the dialog.
