# Proposal: web-app-shell

## Why

Once signed in (#15), the product is still a single flat screen. A real SaaS needs a **home** —
a persistent navigation shell that makes the app feel intuitive and gives the user somewhere to
*be* between tasks: a dashboard, their resumes, their cover letters, and their preferences. This
change builds that authenticated shell and the **Preferences** area, and it wires the auth gate so
signed-out users see the entry page (#15) and signed-in users see the app.

It owns the layout and navigation that the resume workspace (#17) and cover letters (#18) plug
into as sections — those changes fill the sections; this change provides the frame, the routing,
the dashboard, and the settings.

## What Changes

- **ADD** capability `app-shell`: an authenticated layout with a **persistent sidebar** (Dashboard,
  Resumes, Cover letters, Preferences), a **top bar** (brand, theme toggle, account menu with
  sign-out), responsive collapse to a mobile drawer, client-side **routing** between sections, and
  an **auth gate** (signed-out → the #15 entry page; signed-in → the shell). Includes the
  **Dashboard** landing: a primary "Tailor a resume" call to action, a plan/quota summary, and a
  recent-activity area. Resumes and Cover-letters routes render **empty-state placeholders** that
  #17 and #18 replace.
- **ADD** capability `user-preferences`: a **Preferences** screen — account identity (email),
  plan and remaining monthly quota, the theme preference control (Light/System/Dark), sign-out,
  and a clearly-marked **entry point to delete the account** (the actual deletion is owned by
  `pii-retention-deletion`, #19; here it is a labeled affordance that routes there when built).

## Impact

- **Owner:** `app-shell` and `user-preferences` (both new). Consumes the design system (#14) and
  the auth helper/entry (#7, #15). Reads existing endpoints `GET /me` (`user-profile`, #7) and
  `GET /usage` (`usage-metering`, #8); adds **no** new server endpoints.
- **Cost:** none. No LLM calls.
- **PII:** the shell displays the account email (already personal data under `user-profile`); it
  persists nothing new. The delete-account affordance links to the retention/delete capability
  (#19) — this change performs no deletion itself.

## Non-goals

- No tailoring/resume-library implementation (#17) or cover-letter implementation (#18) — only the
  nav frame and empty states. No account-deletion execution (#19). No server changes.
- No server-persisted preferences beyond what already exists; theme preference stays a client
  setting owned by the design system (#14).
