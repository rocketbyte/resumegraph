# api-protection — Tasks

## 1. Core

- [x] 1.1 `libs/core`: `RateLimiter` port (`hit(key, limit, windowSeconds)` → allowed / retry
      after) and `RateLimitedError`, `MisconfiguredError`.

## 2. API

- [x] 2.1 `apps/api`: body limits (7 MB uploads, 1 MB default) and `secureHeaders`.
- [x] 2.2 `apps/api`: Firestore `RateLimiter` adapter (transactional fixed window, `expires_at`)
      and an in-memory one for dev and tests.
- [x] 2.3 `apps/api`: limits on intake, source addition, export and rewrites; `429` + `Retry-After`;
      fail open and report.
- [x] 2.4 `apps/api`: refuse dev auth and the memory store in a deployed runtime (`503`).
- [x] 2.5 `apps/api`: `maxInstances` on the function.
- [x] 2.6 Specs for each of the above.

## 3. Verify

- [x] 3.1 `nx run-many -t test,lint,typecheck` for `core`, `api`.
