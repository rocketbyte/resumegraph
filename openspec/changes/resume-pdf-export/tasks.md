## 1. One source for the document (`libs/resume-templates`)

- [x] 1.1 Create `libs/resume-templates` (tags `scope:templates`, `type:lib`), depending only on
      `scope:core` and `scope:design`, with server SDKs and HTTP clients banned by
      `bannedExternalImports` — the same discipline `libs/core` and `libs/agents` already carry.
- [x] 1.2 `eslint.config.mjs` — `scope:web` may depend on `scope:templates`; add `scope:render`
      depending on `scope:templates` + `scope:core`; `scope:templates` depends on
      `scope:core` + `scope:design` and nothing else.
- [x] 1.3 Move the template documents, the editable nodes, their stylesheets, the page geometry and
      the paginator out of `apps/web/src/features/template` into the library. A pure move: no
      behaviour change, no rename beyond the import path.
- [x] 1.4 Keep in `apps/web` what is application rather than document — the rail, the format
      toolbar, the download menu, `useDesignerState`, the route, the miniatures.
- [x] 1.5 The library exports what a renderer needs and nothing more: `renderDocument` (components
      by template id), the stylesheet entry points, the page geometry, and the paginator.
- [x] 1.6 The existing editor suite passes unchanged against the moved code before anything else
      starts. This is the gate on the rest of the change.

## 2. The product ships its typefaces

- [x] 2.1 Add the six font files to `libs/resume-templates` — TeX Gyre Heros (**not** Nimbus Sans:
      AGPL, and its exception covers the PDF path only — see `design.md` decision 4), Arimo,
      Carlito, Gelasio, EB Garamond, Tinos — with their licences recorded beside them.
- [x] 2.2 `@font-face` declarations in the library's stylesheet, subset to the Latin ranges a
      résumé uses, `font-display: swap`, and each family listed **ahead of** its existing stack in
      `DOCUMENT_FONTS` so a failed load degrades to today's behaviour.
- [x] 2.3 `libs/core` — `DOCUMENT_FONTS` entries name the supplied family; the stacks stay as the
      declared fallback. No entry is added or removed; no stored value changes.
- [x] 2.4 Test: every catalog entry names a font file the library ships, so a seventh typeface
      cannot be added without one.
- [x] 2.5 Check both templates at every size scale for the shift the change can cause, and record
      what moved. Recorded in `libs/resume-templates/src/fonts/README.md`, and confirmed in a
      browser: `arial`, `georgia` and `times` are metric-identical to the faces they replace,
      `helvetica` moves under 1%, and `calibri` and `garamond` narrow — the two entries macOS was
      never drawing in the named typeface at all. Nothing overflows at any scale on any template.
- [ ] 2.6 **The two template display faces are still the reader's.** Cobalt's `--c-display` and
      Meridian's `--m-display` are system stacks — Cambria, Iowan Old Style, Palatino — and so
      resolve from whatever is installed: Cambria on Windows, Times New Roman on macOS, neither in
      the render container. They are not in `DOCUMENT_FONTS`, so section 2 did not reach them, but
      a heading drawn in a face the server does not have breaks the fidelity guarantee 9.3 tests.
      Supply them too, or state why a template's own face may differ between screen and file.

## 3. The render service (`apps/render`)

- [ ] 3.1 Create `apps/render` (tag `scope:render`, `type:app`): a small HTTP server over headless
      Chromium, containerized, no Firebase SDK, no Firestore, no auth of its own beyond verifying
      the caller's identity token.
- [ ] 3.2 Render path: résumé + presentation → `renderToStaticMarkup` of the shared components →
      one self-contained HTML document with the library's stylesheets and fonts inlined →
      `page.setContent` → paginate in-page with the shared paginator (sheet gap zero) →
      `page.pdf({ printBackground: true, preferCSSPageSize: true })`.
- [ ] 3.3 One browser process, reused across requests, with bounded concurrency and a hard timeout
      per render; a crashed browser is replaced rather than propagated.
- [ ] 3.4 The service holds nothing: no temp file survives a response, no résumé text is logged,
      and its error reports carry the template id and the failure, never the document.
- [ ] 3.5 Declare a `renderer_version` — bumped by a template change, a font change or a Chromium
      upgrade — and return it with every render, for the cache key.
- [ ] 3.6 Tests: a fixture résumé renders; the PDF has a text layer; extraction over the Executive
      template's two-column skills list reads in document order; a render that exceeds the timeout
      fails cleanly.
- [ ] 3.7 Fidelity test: for a fixture that spans three pages, the page-break positions the service
      computes equal the sheet positions the editor computes for the same input.
- [ ] 3.8 Determinism test: the same stored document rendered twice produces byte-identical output
      at a fixed renderer version, and rendering with a different set of host fonts installed
      changes nothing.
- [ ] 3.9 Purity test: the render path takes the stored résumé, the stored presentation and the
      renderer version, and reads nothing else — no viewport, no locale, no clock, no session.

## 4. The port and the endpoint (`libs/core`, `apps/api`)

- [ ] 4.1 `libs/core` — `DocumentRenderer` port in `domain-ports`: résumé + presentation +
      template id → rendered bytes + renderer version. Framework-free.
- [ ] 4.2 `apps/api` — the Cloud Run adapter: attaches a Google-signed identity token, honours a
      timeout, and surfaces a failure as a failure rather than an empty file.
- [ ] 4.3 `apps/api` — `POST /runs/:id/export`: owner-scoped, gated on the `template_export` grant,
      **unmetered**. Loads the run and its presentation; refuses a run with no tailored résumé.
- [ ] 4.4 `apps/api` — refuse at startup to advertise export when the service location is not
      configured, rather than failing when a candidate asks.
- [ ] 4.5 `apps/api` — telemetry: the export is a span with the template id and the cache outcome;
      no résumé text, no file name, no signed URL.
- [ ] 4.6 Tests: a non-owner is refused; an unentitled account is refused and told what grants it;
      an export consumes no allowance and makes no model call; a render failure returns an error
      and stores nothing.

## 5. The artifact cache (`apps/api`)

- [ ] 5.1 Cache key: a hash over résumé, overlay, template id, style, formats and renderer version.
      Nothing else — anything more re-renders needlessly, anything less serves a stale file.
- [ ] 5.2 Store under a private `exports/{owner}/{key}.pdf` prefix; deliver through a short-lived
      signed URL.
- [ ] 5.3 `storage.rules` + a bucket lifecycle rule expiring the prefix, so retention does not
      depend on a job running.
- [ ] 5.4 Tests: a second export of an unchanged résumé starts no render; a one-character edit
      renders again; a renderer-version bump renders again; a signed URL expires.

## 6. The editor's download (`apps/web`)

- [ ] 6.1 `DownloadMenu` / `EditResume`: the PDF entry calls the endpoint, shows that it is running,
      downloads the returned file, and reports a failure. `.docx` stays listed and unavailable.
- [ ] 6.2 The plain-text export is untouched.
- [ ] 6.2a Audit every editor control against `ResumePresentationSchema`: each one's effect is
      expressible in the stored presentation, and none holds state only the session knows. A test
      that changes text, bullets, typeface, scale, ink, per-field formatting and template, saves,
      reloads, and finds all of it.
- [ ] 6.3 `window.print()` remains reachable as the browser's own print, and stops being described
      as the product's page-accurate export.
- [ ] 6.4 Tests: choosing PDF calls the endpoint and does not open the print dialog; a running
      export is visible; a failure is reported and downloads nothing.

## 7. Deployment (`firebase.json`, Cloud Run)

- [ ] 7.1 Container build + deploy target for `apps/render`; scale-to-zero; invoker restricted to
      the API's service account; no public ingress.
- [ ] 7.2 The API's service account granted invoke permission, and only it.
- [ ] 7.3 The render service's URL as non-secret runtime configuration for the API.
- [ ] 7.4 Deploy the two independently, and verify that deploying one leaves the other's artifact
      unchanged.

## 8. Retention (hand-off to #28)

- [ ] 8.1 Record in `pii-retention-deletion`'s scope that rendered artifacts under the exports
      prefix are derived PII: deleted with the run they were rendered from, in addition to the TTL.
      Named there rather than left implied — the same treatment #29's overlay received.

## 9. Verification

- [ ] 9.1 `openspec validate resume-pdf-export --strict` passes.
- [ ] 9.2 `pnpm nx affected -t lint typecheck test build` passes; module boundaries hold —
      `libs/resume-templates` imports no server SDK, `apps/render` imports no Firebase.
- [ ] 9.3 Both templates, at three size scales and two inks, exported and compared page-by-page
      against the editor's sheets. Record the comparison.
- [ ] 9.4 An exported PDF put through a text extractor: reading order correct on both templates.
- [ ] 9.5 A cold export and a cached export timed, and both recorded.
- [ ] 9.6 The service confirmed unreachable without the API's identity, from outside the project.
