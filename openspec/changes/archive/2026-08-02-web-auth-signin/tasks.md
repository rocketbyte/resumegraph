## 1. UI-free auth-state subscription

- [x] 1.1 `auth.ts`: add `onAuthChange(cb)` wrapping `onAuthStateChanged`, reporting a boolean and returning an unsubscribe

## 2. Wire the control into the screen

- [x] 2.1 `app.tsx`: injectable `AuthControls` (signIn/signOut/onAuthChange), defaulting to the real helpers — mirrors the injected `client` so tests never touch Firebase
- [x] 2.2 Track live auth state via `useEffect(onAuthChange)`; `null` until first event so no control flickers during session restore
- [x] 2.3 Header shows "Sign in with Google" when signed out, "Sign out" when signed in
- [x] 2.4 The `run.signedOut` message gains its own sign-in button — no longer a dead end
- [x] 2.5 `styles.css`: header becomes a flex row with the auth control on the right

## 3. Tests

- [x] 3.1 `app.spec.tsx`: `stubAuth()` helper; existing 3 tests pass the stub
- [x] 3.2 signed-out → sign-in shown, signed-in → sign-out shown, state flip after load updates the control
- [x] 3.3 clicking sign-in calls `signIn`; the 401 path now asserts a sign-in button is present
- [x] 3.4 `nx run-many -t lint typecheck test --projects=web` green (8 tests)

## 4. Deploy

- [x] 4.1 Rebuild SPA (URL inline) + `firebase deploy --only hosting`
- [x] 4.2 Verify the live bundle contains "Sign in with Google" / "Sign out"

## 5. Depends on (owner)

- [ ] 5.1 Google sign-in provider enabled in Firebase console (done earlier this session)
- [ ] 5.2 `resume-graph-stack.web.app` in Auth authorized domains — auto-added for `.web.app`, but verify if popup sign-in fails with `auth/unauthorized-domain`
