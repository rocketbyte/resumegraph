## 1. One source for the document (`libs/resume-templates`)

- [x] 1.1 Create `libs/resume-templates` (tags `scope:templates`, `type:lib`), depending only on
      `scope:core` and `scope:design`, with server SDKs and HTTP clients banned by
      `bannedExternalImports` — the same discipline `libs/core` and `libs/agents` already carry.
- [x] 1.2 `eslint.config.mjs` — `scope:web` may depend on `scope:templates`; `scope:templates`
      depends on `scope:core` + `scope:design` and nothing else.
- [ ] 1.2a `eslint.config.mjs` — `scope:api` may depend on `scope:templates` (design decision 2).
      No `scope:render`: there is no render app (decision 1b). Assert `scope:templates` still
      imports no server SDK.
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
- [ ] 2.6 **The two template display faces are still the reader's — and this gates section 3.**
      Cobalt's `--c-display` and Meridian's `--m-display` are system stacks — Cambria, Iowan Old
      Style, Palatino — and so resolve from whatever is installed: Cambria on Windows, Times New
      Roman on macOS. They are not in `DOCUMENT_FONTS`, so section 2 did not reach them. Ship them
      as bundled faces the same way (Caladea is the Cambria metric clone), so screen and file
      resolve the same heading. Until they are shipped, every fidelity test below measures a
      document the renderer cannot draw.
- [ ] 2.7 Out-of-subset glyphs: the shipped faces are subset to `latin` + `latin-ext`, and
      `fonts.css` relies on the browser's per-glyph fallback to the reader's machine for anything
      outside them. Confirm the renderer's fallback for a name in Greek, Cyrillic or CJK — the
      stock image ships DejaVu, Noto CJK and Noto colour emoji — and record what a candidate whose
      name is outside the subsets sees on screen versus in the file.

## 3. The document builder (`apps/api`)

The browser is a pinned, stock dependency (design decision 1), so there is no service of ours to
write here — only the document it is given. Gated on 2.6.

- [ ] 3.1 `buildExportDocument(resume, presentation)` in `apps/api`: `renderToStaticMarkup` of the
      shared components → one **self-contained** HTML document, with the library's stylesheets
      inlined, the selected typeface's woff2 faces inlined as data URIs, and `@page { margin: 0 }`.
      No external reference of any kind, so the renderer resolves no URL and fetches nothing.
- [ ] 3.2 Bundle the shared paginator plus a driver — measure, plan, apply, then set a done flag —
      as an inline `<script>`, sheet gap zero. The driver is the only export-only code; it calls
      the library's paginator rather than restating it.
- [ ] 3.3 Declare a `renderer_version` composed of the template/library version **and the pinned
      renderer image digest**, so a template change, a font change or an engine change each
      invalidate the cache by the same mechanism.
- [ ] 3.4 Tests: the built document references nothing external (assert no `http(s):` or relative
      `url()` survives); the selected typeface's faces are present and no others; the document
      contains no credential, no signed URL and no account identifier.
- [ ] 3.5 Fidelity test: for a fixture spanning three pages, the break positions the driver computes
      equal the sheet positions the editor computes for the same input.
- [ ] 3.6 Purity test: the builder takes the stored résumé, the stored presentation and the renderer
      version, and reads nothing else — no viewport, no locale, no clock, no session.
- [ ] 3.7 Determinism test: the same stored document builds byte-identical HTML twice, and renders
      byte-identical PDFs at a fixed renderer version.
- [ ] 3.8 Render tests against the real service: a fixture renders; the PDF has a text layer;
      extraction over the Executive template's two-column skills list reads in document order; a
      template that throws is reported as a failure (`failOnConsoleExceptions`) rather than
      returning a résumé silently paginated as one page.

## 4. The port and the endpoint (`libs/core`, `apps/api`)

- [ ] 4.1 `libs/core` — `DocumentRenderer` port in `domain-ports`: résumé + presentation +
      template id → rendered bytes + renderer version. Framework-free.
- [ ] 4.2 `apps/api` — the Gotenberg adapter: posts the built document to
      `/forms/chromium/convert/html` with `preferCssPageSize`, `printBackground`,
      `generateTaggedPdf`, `failOnConsoleExceptions` and `waitForExpression` naming the driver's
      done flag; attaches a Google-signed identity token; honours a timeout; and surfaces a failure
      as a failure rather than an empty file.
- [ ] 4.2a The timeout ladder, each layer strictly shorter than the one outside it: the render
      request, then the service's request timeout, then the adapter's. Assert the ordering in a
      test, because getting it backwards is silent until an instance is held for the full default.
- [ ] 4.2b One retry on a fresh request, then fail. A document that hangs the layout engine must
      not be retried indefinitely; the failure carries the template id and the document hash,
      never the text.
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
      downloads the returned file, and on failure reports it **and offers the browser's own print**
      rather than dead-ending. `.docx` stays listed and unavailable.
- [ ] 6.2 The plain-text export is untouched.
- [ ] 6.2a Audit every editor control against `ResumePresentationSchema`: each one's effect is
      expressible in the stored presentation, and none holds state only the session knows. A test
      that changes text, bullets, typeface, scale, ink, per-field formatting and template, saves,
      reloads, and finds all of it.
- [ ] 6.3 `window.print()` remains reachable as the browser's own print, stops being described as
      the product's page-accurate export, and becomes the export's automatic fallback. Stacked with
      the cache this leaves no hard-fail state: an unchanged résumé downloads with the renderer
      offline, and a changed one degrades to the path that worked before this change.
- [ ] 6.4 Tests: choosing PDF calls the endpoint and does not open the print dialog; a running
      export is visible; a failure is reported, downloads nothing, and offers the print fallback;
      an export succeeds with the renderer unreachable when the artifact is already cached.

## 7. Deployment (Cloud Run)

- [ ] 7.1 Deploy `gotenberg/gotenberg:8-chromium-cloudrun` **pinned by digest**, not by tag — a
      floating tag means the same résumé prints differently one Tuesday, silently. Record the
      digest where `renderer_version` reads it.
- [ ] 7.2 Service configuration, per design decision 8: `--cpu=1 --memory=2Gi --concurrency=1
    --min-instances=0 --cpu-boost`, `--max-instances` set explicitly as the cost and blast-radius
      ceiling, no public ingress, same region as the API.
- [ ] 7.3 The API's service account granted invoke permission, and only it.
- [ ] 7.4 The render service's URL as non-secret runtime configuration for the API.
- [ ] 7.5 Deploy the two independently, and verify that deploying one leaves the other's artifact
      unchanged. Gradual traffic migration on the renderer, so a bad revision is not all-or-nothing.
- [ ] 7.6 A warm-up ping when the editor opens, so the first export does not pay the cold start.
      Measure before deciding whether `--min-instances=1` is worth its standing cost; it is the
      one line item here that costs real money.

## 8. Retention (hand-off to #28)

- [ ] 8.1 Record in `pii-retention-deletion`'s scope that rendered artifacts under the exports
      prefix are derived PII: deleted with the run they were rendered from, in addition to the TTL.
      Named there rather than left implied — the same treatment #29's overlay received.

## 9. Verification

- [ ] 9.1 `openspec validate resume-pdf-export --strict` passes.
- [ ] 9.2 `pnpm nx affected -t lint typecheck test build` passes; module boundaries hold —
      `libs/resume-templates` imports no server SDK, and `scope:api → scope:templates` is the only
      new edge.
- [ ] 9.3 Both templates, at three size scales and two inks, exported and compared page-by-page
      against the editor's sheets. Record the comparison.
- [ ] 9.4 An exported PDF put through a text extractor: reading order correct on both templates.
- [ ] 9.5 A cold export and a cached export timed, and both recorded.
- [ ] 9.6 The service confirmed unreachable without the API's identity, from outside the project.
- [ ] 9.7 Soak: a few hundred sequential renders against the deployed service, watching latency and
      error rate. This is the only way a leak shows up before production does — and the check that
      the decision to take the browser as a dependency actually paid.
- [ ] 9.8 Burst: enough concurrent exports to exceed `--max-instances`, confirming the surplus is
      shed or queued within the timeout ladder rather than failing the candidate's download.
- [ ] 9.9 Failure drill: with the renderer deliberately unreachable, a cached export still
      downloads and an uncached one degrades to the print fallback with an honest message.
