## 1. Domain (libs/core)

- [x] 1.1 `libs/core`: `SharedResumeSchema` (stored copy) and `PublicResumeViewSchema` (public response: resume and presentation only), `ShareStatusSchema` (owner view) and `ShareRequestSchema` (`{ visibility }`), `ShareVisibilitySchema` and `DEFAULT_SHARE_VISIBILITY`
- [x] 1.2 `libs/core`: `publicCopy(result, presentation, visibility)`, pure: the finished resume (`shownResume`), withheld fields removed, no edits carried; unit tests that hidden, removed and rewritten content and unticked fields are absent
- [x] 1.3 `libs/core`: `SharedResumeStore` port (`getByLink`, `getByRun`, `put`, `remove`, `removeByRun`, `listByOwner`, `countView`, `removeAllForOwner`); the link id (128 bits, base64url) is generated in the owner route from `node:crypto`
- [x] 1.4 `libs/core`: `DATA_INVENTORY` entry `shared_resumes` (`content`, `contract`, `until_deleted`, `erase`)

## 2. Storage (apps/api)

- [x] 2.1 `apps/api`: `firestore-shared-resume-store.ts` implementing the port; `countView` with `FieldValue.increment`; memory store for dev and tests
- [x] 2.2 `firestore.indexes.json`: no index needed (two equality filters are served by single-field indexes, as `resume_versions` is); `firestore.rules` stays deny-all for the collection
- [x] 2.3 `apps/api`: eraser for `shared_resumes` in the account deletion table; the personal data export includes each copy

## 3. Owner routes (apps/api)

- [x] 3.1 `apps/api`: `GET/PUT/DELETE /runs/:id/share` (create or re-take the copy with `publicCopy`, `409` without a finished resume, `outdated` from `source_updated_at`), `GET /shares`
- [x] 3.2 `apps/api`: `DELETE /runs/:id` removes the run's copy; failures reported through `deps.reportFailure`
- [x] 3.3 `apps/api`: route tests: share → public read has no contact and no replaced text by default; update keeps link id and count; stop sharing → `404`; deleting the run → `404`

## 4. Public routes (apps/api)

- [x] 4.1 `apps/api`: `makePublicLimit` reusing `clientAddress`/`addressKey`, failing closed, `public_read` and `public_view` limits with env overrides
- [x] 4.2 `apps/api`: `publicRoutes`: `GET /public/resumes/:link_id` and `POST /public/resumes/:link_id/views`, `Cache-Control: no-store`, `404` for unknown links, a copy that no longer parses is reported and answers `404`
- [x] 4.3 `apps/api`: App Check exempts the `/public/` prefix; `onError` maps the public limit to `429` with `Retry-After`
- [x] 4.4 `apps/api`: tests: limit refuses past the window and with no key; response carries no owner id, run id or count; README rows for the new limits

## 5. Public page (apps/web)

- [x] 5.1 `apps/web`: `share.html` (robots meta, theme boot) and `src/share/main.tsx` as a second Vite input; no Firebase, router, shell or Sentry imported (checked on the build output: the entry loads ~136 KB of JS gzipped and no Firebase or Sentry chunk)
- [x] 5.2 `apps/web`: `SharePage`: fetch, render with `TemplateDocument`, "Made with Resume Graph" footer link, "no longer available" on `404`, retry on other failures
- [x] 5.3 `apps/web`: view counting once per link per day per browser, skipped for the owner's own browser; storage access wrapped so a blocked storage still renders
- [x] 5.4 `firebase.json`: `/r/**` → `/share.html` before the catch-all
- [x] 5.5 `apps/web`: page test: renders a shared resume; shows the unavailable state on `404`; counts once and not for the owner

## 6. Share card (apps/web)

- [x] 6.1 `apps/web`: share client (`getShare`, `share`, `stopSharing`, `listShares`)
- [x] 6.2 `apps/web`: Share popover card on the saved resume: visibility checkboxes with the recommended defaults and Share; then the link with copy, View public page (marks the owner's browser), views and last viewed, Publish changes only when outdated or settings changed, Stop sharing; open state in `?share`; a Share item in the document card menu linking to it
- [x] 6.3 `apps/web`: "Shared · N views" on document cards from `GET /shares`
- [x] 6.4 `apps/web`: messages in `en.json` and `es.json`
- [x] 6.5 `apps/web`: screen test: share with the defaults and one change, get the link and View public page, stop sharing; Publish changes when outdated

## 7. Verify

- [x] 7.1 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `pnpm exec tsc -b apps/web/tsconfig.spec.json`, `pnpm nx format:check`
- [ ] 7.2 Manual check in the emulator: share from the preview and from the card menu, open in a private window, count, edit and publish changes, stop sharing; confirm the public entry's network panel loads no Firebase script
