# get-started-checklist — Tasks

## 1. Core (libs/core)

- [x] 1.1 `GET_STARTED_STEPS` (`profile`, `resume`, `application`, `assessment`),
      `GetStartedStepSchema` and `GetStartedViewSchema`; exported from `@resumegraph/core`.
- [x] 1.2 `UserProfileSchema.get_started_closed_at` (optional ISO timestamp). Confirm the
      `PATCH /me` schema stays `.strict()` and does not accept it.

## 2. API (apps/api)

- [x] 2.1 `GET /me/get-started`: read the profile; when closed answer `{ closed: true }`;
      otherwise run the four checks in parallel (career profile `get`, a one-item run page, a
      one-item application page archived and not, assessment results) and answer the steps.
      When all four are done, record `get_started_closed_at` and answer `closed: true`. Store
      failures throw to `onError`.
- [x] 2.2 `POST /me/get-started/close`: record `get_started_closed_at` if absent; return the
      profile.
- [x] 2.3 Persist the field through the Firestore and in-memory `ProfileStore` upserts (no
      adapter change beyond carrying the field). Confirm the personal-data export and account
      deletion carry it with the profile.
- [x] 2.4 One route spec: a resume on a paid plan with the allowance reset is done; an archived
      application is done; all four done closes it; a closed checklist makes no store reads;
      closing twice keeps the first time.

## 3. Web (apps/web)

- [x] 3.1 A small client for the two routes, injected into the shell like its other clients.
- [x] 3.2 The card in `shell/Sidebar.tsx`: heading, "N of 4 done" with a meter, the four steps
      (links when open, the first open one marked Next; done marked in words), the close
      control (optimistic, restored with a toast on failure). Hidden on the icon rail. Not
      requested when the profile has `get_started_closed_at`. Refetched on window focus.
- [x] 3.3 Messages in English and Spanish (heading, progress sentence, the four steps, Next,
      Done, close label).
- [x] 3.4 One shell test: a new account sees 0 of 4 with the profile step next and its link;
      closing hides the card and sends the close request; a closed profile makes no request.

- [x] 3.5 Finishing: `completed: true` on the completing read; the card's "You're all set"
      moment; motion-safe tick and bar animation.
- [x] 3.6 Analytics: `get-started-completed` and `get-started-closed` in `analytics.ts`.
- [x] 3.7 Shell: "Tailor to a job" heads the expanded rail; the floating button is phone-only;
      plan and account rows share the nav rows' icon column and hover.

## 4. Check

- [x] 4.1 `pnpm nx run-many -t test,typecheck,lint -p core api web`, `pnpm nx format:check`, and
      `pnpm exec tsc -b apps/web/tsconfig.spec.json` (run on Offload; `format:check` flags only
      the untracked paraglide cache the container generates).
- [ ] 4.2 In the running app (Offload): a new account walks the four steps and the card ticks
      each one, then closes itself; a second account closes it early and it stays closed after a
      reload and on another browser.
