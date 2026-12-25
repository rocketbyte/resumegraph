## 1. API

- [x] 1.1 `CustomTokenMinter` beside the identity resolver; Firebase adapter; wired in the composition root (dev auth: unavailable)
- [x] 1.2 `POST /auth/extension-token`: verified caller, guests refused, rate limited (`extension_token`), failures reported
- [x] 1.3 Route tests: a token for the caller; a guest refused

## 2. Web

- [x] 2.1 `/extension/connect`: allowlist check (`VITE_EXTENSION_IDS`), mint, hand over, say what happened
- [x] 2.2 One screen test: an unlisted id is refused and nothing is requested

## 3. Extension

- [x] 3.1 `apps/extension` (Nx, Vite, MV3 manifest from env: API host permission, app origin for `externally_connectable`)
- [x] 3.2 The page reader: JSON-LD `JobPosting` (graphs, arrays, HTML → text, enums), title fallback; unit tests
- [x] 3.3 Sign-in: service worker accepts the app-origin token; popup signs in with `firebase/auth/web-extension`
- [x] 3.4 Popup: read → form (schema-validated) → save → open; duplicate by link; signed-out and failure states
- [x] 3.5 Icons, README (load unpacked, store submission, permission justifications, privacy disclosure)

## 4. Checks

- [x] 4.1 Lint boundaries (`scope:extension`), typecheck, tests, build; load unpacked and save a real posting
