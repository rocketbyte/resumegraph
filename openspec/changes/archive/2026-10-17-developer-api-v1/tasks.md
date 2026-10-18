# developer-api-v1 — Tasks

## 1. Domain (libs/core)

- [ ] 1.1 `libs/core`: `api-key.ts` — key format and parser, `ApiScopeSchema`, `ApiKeySchema` (view
      without the hmac), create request; `ApiKeyStore` port; `DATA_INVENTORY` entries `api_keys`,
      `idempotency_keys` (TTL 24 h).
- [ ] 1.2 `libs/core`: `hasApiAccess(plan)` (pro and retired starter; not free) and "Developer API"
      in the paid plans' `includes` (en/es); tests.
- [ ] 1.3 `libs/core`: `problem.ts` — `ProblemSchema`, `problemFor(code, status, request_id)`.
- [ ] 1.4 `libs/core`: `IdempotencyStore` port (begin / complete / replay with fingerprint).

## 2. Keys (apps/api)

- [ ] 2.1 `apps/api`: `adapters/firestore-api-key-store.ts` — HMAC lookup, constant-time compare,
      throttled `last_used_at`, revoke; in-memory twin; `CVGS_API_KEY_PEPPER` (refused unset in a
      deployed runtime, through `deployedMisconfiguration`).
- [ ] 2.2 `apps/api`: key routes on the session door only, behind re-authentication; cap of 10;
      `403 plan_required` without a paid plan.
- [ ] 2.3 `apps/api`: account deletion revokes and erases keys first; export lists keys without
      hashes.

## 3. The /v1 door (apps/api)

- [ ] 3.1 `apps/api`: `v1/auth.ts` — bearer key → owner + scopes; identical 401s; then the
      enforced plan → `403 plan_required` when it has no API access (keys kept).
- [ ] 3.2 `apps/api`: `requireScope` (no-op on the session door) added to every mounted route module.
- [ ] 3.3 `apps/api`: problem-details error mapper for `/v1` reusing `onError`'s classification and
      reporting.
- [ ] 3.4 `apps/api`: `X-Request-Id`, no CORS, `Cache-Control: no-store` on `/v1`.
- [ ] 3.5 `apps/api`: idempotency middleware + `adapters/firestore-idempotency-store.ts` (TTL).
- [ ] 3.6 `apps/api`: per-key limits of 120 reads / 30 writes per minute
      (`CVGS_API_READS_PER_MINUTE`, `CVGS_API_WRITES_PER_MINUTE`), and `RateLimit-Policy` / `RateLimit` headers.
- [ ] 3.7 `apps/api`: the route table and the `/v1` mount from it.

## 4. Contract (apps/api, CI)

- [ ] 4.1 `apps/api`: `v1/openapi.ts` — OpenAPI 3.1 from the route table via `z.toJSONSchema`;
      `GET /v1/openapi.json`.
- [ ] 4.2 `apps/api`: `v1/routes.spec.ts` — router ↔ document equality; every route scoped; no
      metered route.
- [ ] 4.3 CI: generate the document and diff it with oasdiff against the last published one; fail a
      breaking change without a major bump.

## 5. Security tests (apps/api)

- [ ] 5.1 `apps/api`: OWASP table tests — free account refused, lapsed key refused then served
      after resubscribing, foreign ids on every `/v1` route, revoked/expired/unknown
      keys, insufficient scope, unknown fields, no CORS, headers, keys never in logs or spans
      (`trace-shape.spec.ts`).

## 6. Web and docs

- [ ] 6.1 `apps/web`: Settings → Developer — list, create (scopes, expiry), show-once dialog, revoke;
      re-authentication; on a plan without access, the paid plans instead of Create; i18n en/es.
- [ ] 6.2 `apps/marketing`: API reference page rendered from the OpenAPI document at build time.

## 7. Check

- [ ] 7.1 `pnpm nx run-many -t test,typecheck,lint -p core api web marketing`, `pnpm exec tsc -b
apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
