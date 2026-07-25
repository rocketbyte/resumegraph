# Tasks: web-account-settings

## 1. Domain (`libs/core`)

- [x] 1.1 `user.ts`: add optional `first_name` / `last_name` to `UserProfileSchema`, capped at
      `MAX_NAME_LENGTH` (60) and marked `@pii`.
- [x] 1.2 `user.ts`: add `UpdateProfileRequestSchema` — the two name fields only, `.strict()` so a
      client that sends `uid`/`email`/`created_at` is rejected, trimmed, empty string allowed as
      "clear".
- [x] 1.3 `plans.ts`: replace `PLAN_LIMITS` with a `PLANS` catalog carrying `name`, `price_cents`,
      `currency`, `cadence`, `limit`, `includes[]`; keep `planLimit()` reading from it so the meter
      has one source. Inclusions state only real capabilities.
- [x] 1.4 Test: the advertised monthly allowance equals the enforced limit for every plan.

## 2. API (`apps/api`)

- [x] 2.1 `routes/me.ts`: `PATCH /me` — owner-scoped, parse with `UpdateProfileRequestSchema`,
      merge onto the existing profile (creating it if absent), return the updated profile.
- [x] 2.2 Empty string clears the field; `created_at`, `email`, and `uid` are preserved.
- [x] 2.3 Tests: names saved and returned; unknown/server-owned fields rejected 400; `created_at`
      preserved; empty clears; 401 without identity; a second user's update touches only their own
      profile.

## 3. Web (`apps/web`)

- [x] 3.1 `api.ts`: add `updateMe(input)` to `AccountClient`.
- [x] 3.2 Rewrite `routes/Preferences.tsx` as the Account Settings screen: header + subtitle,
      Profile Information card (first name, last name, disabled email + reason, Save Changes in the
      card header), plan card, payment card, then the existing Appearance / Session / Delete
      account.
- [x] 3.3 Save is disabled until a field differs from the loaded profile; success and failure are
      reported inline (`role="status"` / `role="alert"`); typed values survive a failure.
- [x] 3.4 Lift the saved profile to `AppShell` so the sidebar name updates in the same tick.
- [x] 3.5 Plan card: `CURRENT PLAN` badge, plan name, price + cadence, inclusions from the catalog,
      quota meter (used of limit), disabled "Change plan" with the reason.
- [x] 3.6 Payment card: states that billing is not connected; no card, renewal date, or cancel.
- [x] 3.7 `displayName()` prefers the typed name over the email local-part; sidebar/top bar unchanged
      otherwise.
- [x] 3.8 Styles on design-system tokens; two-column layout collapses on narrow viewports.
- [x] 3.9 Tests: fields render from the profile; save disabled until edited; save reports success;
      failure keeps the edit; plan name/price/inclusions/quota render; change-plan disabled; payment
      card shows no card or renewal date; sidebar name updates after a save.

## 4. Sequencing

- [x] 4.1 ROADMAP: insert at #21 and renumber `pii-retention-deletion` → #22,
      `template-gallery-export` → #23, `latex-render-service` → #24.
- [x] 4.2 `openspec validate web-account-settings --strict` passes.
