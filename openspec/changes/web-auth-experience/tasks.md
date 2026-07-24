# Tasks: web-auth-experience

## 1. Auth helper extension (apps/web)

- [x] 1.1 `src/auth.ts`: add `signInWithEmail`, `createAccount`, `sendPasswordReset`; keep Google
      `signIn`/`signOut`/`getIdToken`/`onAuthChange`; all UI-free, emulator-aware
- [x] 1.2 `src/features/auth/authErrors.ts`: map Firebase error codes → friendly messages

## 2. Entry surface (apps/web)

- [x] 2.1 `features/auth/ValuePanel.tsx`: brand lockup, three value points, before→after demo
      with an ATS-ready `Badge` (static/illustrative — no LLM call)
- [x] 2.2 `features/auth/SignInForm.tsx`: `Tabs` (Sign in / Create account), Google button, email
      + password `Field`s, forgot-password link, loading + inline `Alert` errors
- [x] 2.3 `features/auth/ResetPasswordForm.tsx`: email field → send reset → confirmation → back
- [x] 2.4 `features/auth/AuthPage.tsx`: responsive split layout (form-first on narrow), composes
      the above on the design system

## 3. Tests (apps/web)

- [x] 3.1 `authErrors`: representative codes map to expected messages
- [x] 3.2 `SignInForm` with a mocked helper: email/password submit calls the helper; Google path;
      pending state disables submit; error path shows an `Alert`; create-account switch
- [x] 3.3 `ResetPasswordForm`: submit requests reset, shows confirmation, offers back-to-sign-in
- [x] 3.4 Reset confirmation is identical for known/unknown email (no enumeration)

## 4. Validate

- [x] 4.1 `nx run-many -t typecheck lint test build` green
- [x] 4.2 `openspec validate web-auth-experience --strict` passes
