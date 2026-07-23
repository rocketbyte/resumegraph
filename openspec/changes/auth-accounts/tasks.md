## 1. Core (libs/core)

- [x] 1.1 `UserProfileSchema` (`uid`, optional `email` `@pii`, `created_at`) + inferred type;
      export from barrel
- [x] 1.2 `ProfileStore` port (`get(uid)`, `upsert(profile)`); `UnauthorizedError` domain error

## 2. API auth (apps/api)

- [x] 2.1 `adapters/firebase-auth.ts`: `createFirebaseOwnerResolver()` verifying
      `Authorization: Bearer` via `getAuthAdmin().verifyIdToken`, returning `uid`; throw
      `UnauthorizedError` on missing/invalid
- [x] 2.2 `createApp`: `app.onError` maps `UnauthorizedError` → 401, other errors → 500
- [x] 2.3 `composition.ts`: pick resolver by `CVGS_AUTH` (`dev` → dev resolver, else Firebase)

## 3. Profile (apps/api)

- [x] 3.1 `adapters/firestore-profile-store.ts`: `ProfileStore` over `users/{uid}` (merge upsert)
- [x] 3.2 `routes/me.ts`: `GET /me` — resolve owner, upsert profile, return it (owner-scoped)
- [x] 3.3 Wire `ProfileStore` into `RunsDeps`/`buildDeps`; mount `/me`

## 4. Web client helper (apps/web)

- [x] 4.1 `src/auth.ts`: init Firebase client SDK from Vite env; `signIn`, `signOut`,
      `getIdToken`; emulator-aware in dev (UI-free)

## 5. Tests (apps/api)

- [x] 5.1 Fake verifying resolver: missing/invalid token → 401 on run endpoints, no LLM call
- [x] 5.2 `GET /me` creates the profile on first call and preserves `created_at` on the second
- [x] 5.3 Owner scoping: a user cannot read another user's run or profile

## 6. Validate

- [x] 6.1 `nx run-many -t typecheck lint test build` green offline (no Auth/emulator)
- [x] 6.2 `openspec validate auth-accounts --strict` passes
