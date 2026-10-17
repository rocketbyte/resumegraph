# application-tracker — Tasks

## 1. Shell (apps/web)

- [x] 1.1 `apps/web`: `Sidebar.tsx` — the Job search group with Applications (`owns` for
      `/applications` and below), its `aria-labelledby` heading; i18n keys `nav_group_job_search`,
      `nav_applications`. Update `AppShell.spec.tsx`.
- [x] 1.2 `apps/web`: routes `/applications`, `/applications/new` (dialog over the page beneath, as
      the plan surface does), `/applications/:id`; lazy-loaded.

## 2. Data hooks (apps/web)

- [x] 2.1 `apps/web`: `features/applications/useApplications` — paged load of active (or archived)
      summaries, client-side search over role/company/tags.
- [x] 2.2 `apps/web`: `useApplication(id)` with optimistic `moveStage` (per-application queue,
      rollback + toast on refusal) and `saveDetails` handling the typed `412` (sending `If-Match`).
- [x] 2.3 `apps/web`: address state helpers for `view`, `q`, `archived`, `stage`, `sort`, `tab`,
      with the device fallback for `view` (try/catch around storage).

## 3. Board and list (apps/web)

- [x] 3.1 `apps/web`: add `@dnd-kit/core` and `@dnd-kit/utilities` at exact versions (no `sortable`: a
      column is ordered by activity, never by hand); `ApplicationCard`
      (monogram with a name-derived tint, compact salary via `Intl.NumberFormat`, days in stage with
      the 14-day warning icon).
- [x] 3.2 `apps/web`: `ApplicationBoard` — six stage columns + collapsible Closed, pointer/touch/
      keyboard sensors, localized live-region announcements, drop-on-Closed reason menu.
- [x] 3.3 `apps/web`: narrow-viewport board — scroll-snapped columns with a stage tab strip, drag
      disabled, "Move to…" in the card menu.
- [x] 3.4 `apps/web`: `ApplicationList` — sortable columns, stage filter, two-line rows below 720px.
- [x] 3.5 `apps/web`: `routes/Applications.tsx` — header, view switch, search, archived view, empty
      states.
- [x] 3.6 `apps/web`: tests — view and search survive reload, keyboard move announced, refused move
      rolls back, Closed collapsed by default, no request to a third-party origin from a card.

## 4. Create and edit (apps/web)

- [x] 4.1 `apps/web`: `CreateApplicationDialog` — role and company required, stage, link, location,
      work mode, "More details" (salary with locale-default currency, source); lands on the page.
- [x] 4.2 `apps/web`: `EditApplicationDialog` for key facts and compensation, sending `version`,
      preserving values on conflict.

## 5. Application page (apps/web)

- [x] 5.1 `apps/web`: `routes/Application.tsx` — header, `StageControl` (stepper + Close as… +
      Reopen to last pipeline stage), tabs in the address, overflow menu (edit, archive, delete with
      the what-goes/what-stays confirmation).
- [x] 5.2 `apps/web`: Overview tab (key facts, compensation, stage history) and the At a glance rail
      at ≥ 1100px.
- [x] 5.3 `apps/web`: Notes tab — composer (⌘/Ctrl + Enter, hint to leave out names and contact
      details), log with note edit/delete and system
      entries, load more.
- [x] 5.4 `apps/web`: Posting tab — paste/edit/save, `postingBlocks` render, "Open original" with
      `noopener noreferrer`.
- [x] 5.5 `apps/web`: tests — tab from address, reopen returns to last stage, conflict keeps form
      values, delete confirmation copy.

## 6. Language and analytics (apps/web)

- [x] 6.1 `apps/web`: every string in `en.json` and `es.json`; stage names, move announcements and
      relative days pluralised per locale.
- [x] 6.2 `apps/web`: analytics events (`applications_view`, `application_stage_moved` with the
      stage only); extend `analytics.spec.ts` to refuse content properties.

## 7. Plans (libs/core)

- [x] 7.1 `libs/core`: "Job search tracker" in every plan's `includes` in `plans.ts` (Free
      included), en/es; update `plans.spec.ts` and the plan-card snapshot tests that read it.

## 8. Check

- [x] 8.1 `pnpm nx run-many -t test,typecheck,lint -p core api web`, `pnpm exec tsc -b
apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
