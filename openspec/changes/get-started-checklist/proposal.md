# get-started-checklist

## Why

A new account lands in a sidebar of six destinations and a large empty space, and nothing says
where to begin or how far it has come. The product works best in a fixed order (a career
profile, a resume drawn from it, an application tracked with it, a skill tested), and a
candidate who skips the profile gets weaker resumes without knowing why.

A short checklist in that empty space shows the next step and the progress made, and goes away
for good once the work is done. It only helps if its ticks are true. The web app cannot
compute them today: the usage view counts this month's allowance (it resets on paid plans),
and the shell sees only _active_ applications. So the steps are decided on the server, from
the records themselves.

## What Changes

- **A "Get started" card in the sidebar**, between Your career and Referral, on the expanded
  rail only. It names four steps in the order the work happens and shows "N of 4 done" with a
  progress bar:
  1. **Build your career profile**: done when the account has a career profile.
  2. **Create your first resume**: done when it has any resume, tailored or blank.
  3. **Track your first application**: done when it has any application, archived or not.
  4. **Test a skill**: done when it has any assessment result.

  An open step links to where it is done; a done step is ticked and no longer a link.

- **It closes for good** when all four are done, or when the candidate closes it with its ×.
  Either way the account records the moment (`get_started_closed_at`) and the card never comes
  back, on any device.
- **`GET /me/get-started`** returns the four steps and whether each is done, derived on read
  from the career profile, resume, application and assessment stores (one small read each). It
  stores nothing. When it finds all four done it closes the card in the same request.
- **`POST /me/get-started/close`** records `get_started_closed_at`. Repeating it keeps the
  first time.
- **The profile carries `get_started_closed_at`**, so the shell, which already reads the profile,
  skips the request once the card is closed.

## Non-goals

- Rewards, streaks or points for finishing.
- Steps the candidate chooses, or steps that change by plan.
- A checklist on the collapsed icon rail: the card lives in the expanded rail's empty space.
  (The phone drawer is the expanded rail, so it shows the card.)
- Remembering a tick once the record behind it is deleted. A step reflects what exists now;
  only the card's closing is remembered.
- Reopening a closed card.

## Capabilities

### New Capabilities

- `get-started`: the checklist's steps, how each is decided, when the card closes, and the
  card in the rail.

### Modified Capabilities

- `user-profile`: the profile gains an optional, server-owned `get_started_closed_at`.

## Impact

- `libs/core`: `GetStartedStepSchema`, `GetStartedViewSchema`, the step order constant;
  `UserProfileSchema.get_started_closed_at`. No new port: the derivation reads the existing
  `CareerProfileStore`, `RunStore`, `ApplicationStore` and `AssessmentResultStore`.
- `apps/api`: `GET /me/get-started` and `POST /me/get-started/close` beside the existing `/me`
  routes. The Firestore `ProfileStore` adapter (owned by `auth-accounts`) persists the new
  field through the upsert it already has; no other adapter changes. No new adapter.
- `apps/web`: the card in `shell/Sidebar.tsx`, a small client for the two routes, messages in
  English and Spanish.
- **Cost:** no model call, no metering change. Up to five Firestore reads per load of the shell
  while the card is open; none once it is closed. Not rate limited: the reads are cheap and
  bounded (one document or a one-item page each).
- **PII and retention:** none added. The view holds booleans; the profile gains a timestamp,
  deleted with the account and included in the personal-data export by the paths that already
  carry the profile. Nothing about the records it checks (names, text, counts) leaves the
  server.
