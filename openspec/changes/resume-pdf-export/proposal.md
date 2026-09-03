# resume-pdf-export

## Why

The product's promise ends at a file. Everything before it — the grounded
rewrite, the template, the editor — exists so a candidate can hand a document to
an employer, and today that hand-off is `window.print()`. The browser's print
dialog is what the editor calls "a page-accurate PDF", and it is page-accurate
only in the sense that it prints the page the candidate is looking at: the output
depends on their browser, on their printer driver's margins, on whether they
notice the "Headers and footers" checkbox, and it cannot be produced by anything
except a human clicking a button in a tab.

The originally planned replacement was `@react-pdf/renderer` — every template
authored a **second** time in a different set of primitives, bound to the first
by a fidelity test. That is a permanent commitment to two definitions of every
template, and two definitions cannot be pixel-identical; they can only be
inspected for drift after each edit. It is the opposite of the guarantee this
change exists to make.

So the export renders **the same components and the same stylesheets** that draw
the document on screen, in a real browser engine, on the server. Fidelity stops
being something a test checks after the fact and becomes something the
architecture cannot break: there is one Harvard template, and the PDF is that
template.

One thing has to change for that guarantee to be true rather than nearly true.
The document's six typefaces are declared today as **system font stacks** — the
document is drawn in whatever the candidate's machine happens to have, so the
same résumé already renders differently on macOS, on Windows, and on a Linux
container. Pixel parity between a screen and a server is not reachable while the
fonts are the machine's. The product therefore has to ship the fonts it names.

## What Changes

- **The document is built where it is stored, and printed by a stock service.**
  `apps/api` renders the shared template components to one self-contained HTML
  document — the stylesheets, the selected typeface's font files and the
  paginator all inlined — and hands it to a private, separately deployed
  **Gotenberg** service (the official `gotenberg/gotenberg:8-chromium-cloudrun`
  image, pinned by digest) which prints it in headless Chromium and returns a
  PDF with a **real text layer** — selectable, and extractable by an ATS.

  The browser tier therefore contains **none of our code**. Chromium's process
  lifecycle, crash recovery, shared-memory sizing, zombie reaping, concurrency
  and health checking become a dependency's solved problem rather than this
  change's backlog — which is the difference between a renderer that works and
  one that keeps working. Building the HTML is pure CPU and milliseconds, so it
  carries none of the blast radius that would put a browser on the API's
  instances.

- **The templates move to a shared library.** `libs/resume-templates` holds the
  template components, their stylesheets, the page geometry, and the paginator,
  so that the editor and the export build from **one source**. This is the whole
  mechanism of the guarantee; everything else is delivery.

- **The screen and the PDF paginate with the same code.** The paginator that
  decides where a sheet ends in the editor is shipped inside the exported HTML
  and runs in the printing browser before the page is printed. The two callers
  differ by one parameter — the gap drawn between sheets on screen is zero on
  paper — and by nothing else.

- **The product ships its typefaces.** Each of the six catalog entries gains a
  bundled font file, chosen to be metric-compatible with the typeface it names
  where such a font exists. The same files are served to the browser and inlined
  into the document sent for printing, so a résumé looks the same on the
  candidate's screen, on a colleague's screen, and in the downloaded file — and
  the renderer needs no fonts of its own for any face the product offers.
  **This can change where an existing résumé's page break falls**, because the
  document is no longer drawn in whatever font the reader's machine substituted.

- **A new endpoint, `POST /runs/:id/export`.** Owner-scoped, entitlement-gated on
  the `template_export` grant that already gates the export control, and
  **unmetered** — it makes no model call. The API builds the document and calls
  the renderer through a new `DocumentRenderer` port; the service itself is not
  publicly reachable and accepts only authenticated service-to-service calls.

- **Rendered PDFs are cached and expire.** A render is keyed by a hash of exactly
  what determines the output — résumé, overlay, template, style, formats, and the
  renderer's own version — and stored in Cloud Storage. Re-downloading an
  unchanged résumé returns the stored file without starting a browser; changing
  one character produces a different key and a new render.

- **The editor's Download menu keeps its shape and changes what PDF means.** The
  entry now downloads the server-rendered file. The plain-text export is
  unchanged. `.docx` is still listed as unavailable, because it still is.

- **The print path stays, and becomes the automatic fallback.** It is no longer
  described as page-accurate — the file the product produces now is — but when a
  render cannot be produced the Download menu falls back to the browser's own
  print rather than dead-ending. With the artifact cache in front of it, an
  export has no hard-fail state: an unchanged résumé downloads with the renderer
  entirely offline, and a new one degrades to the path that worked before this
  change.

## Capabilities

### New Capabilities

- `pdf-export`: producing the résumé as a PDF file that is identical to the
  rendered document — the render service, the export endpoint, the artifact
  cache, and the fidelity guarantee binding the two renderings to one source.

### Modified Capabilities

- `template-rendering`: the document's typefaces are delivered by the product
  rather than resolved from the reader's machine, so a template's appearance is
  a property of the template. Template components and page geometry become
  shared, renderable outside the web app.
- `template-editing`: the export control's PDF entry produces the product's
  rendered file rather than opening the browser's print dialog; the unavailable
  format is still named.
- `firebase-project`: a second deployed compute surface — the render service —
  reachable only by the API's service identity, and a storage location for
  rendered artifacts.

## Impact

- **New**: a Cloud Run service running the **stock** Gotenberg Chromium image —
  the same "separately deployed, stateless" shape the roadmap already reserves
  for the LaTeX service, but with no application code of ours inside it;
  `libs/resume-templates`; a `DocumentRenderer` port in `libs/core`
  (`domain-ports`); and in `apps/api` the document builder (shared components →
  one self-contained HTML string) plus the Gotenberg adapter behind that port.
  **No `apps/render`**: once the browser tier is a stock container, a service
  whose whole job is `renderToStaticMarkup` and one HTTP call is a deployment
  surface bought for nothing.
- **Moved**: `apps/web/src/features/template/templates/**`, `nodes/**`,
  `PagedSheet`'s measurement, and the page geometry, from `apps/web` into
  `libs/resume-templates`. The editor's own surfaces — the rail, the toolbar, the
  download menu, `useDesignerState` — stay in `apps/web`, because they are the
  application, not the document.
- **Boundaries**: a `scope:templates` tag depending only on `scope:core` and
  `scope:design`; `scope:web` **and `scope:api`** may depend on it. That second
  edge is a deliberate widening and is named here rather than discovered in a
  lint failure: the API gains React server rendering and the template
  stylesheets. The rule it bends is that frameworks and SDKs stay out of the
  domain, and `libs/resume-templates` carries neither — it is barred from
  importing Firebase, Hono or any server SDK. What the boundary was really
  protecting against was a browser on the API's instances, and no browser
  runs there.
- **Config**: a Cloud Run service pinned to a Gotenberg image digest and its
  deploy step; the API gains the render service's URL as non-secret runtime
  configuration; a Storage prefix for rendered artifacts with a lifecycle rule.
- **Dependencies**: `react-dom/server` in `apps/api`, for the document builder.
  The browser arrives as a **pinned container image**, not an npm package:
  **neither Puppeteer nor Playwright is introduced**, so no browser lifecycle
  code is written or maintained here. **`@react-pdf/renderer` is never
  introduced** either — the roadmap's earlier plan for it is dropped, with the
  reason recorded here.
- **Retention (#28)**: `pii-retention-deletion` gains one item — the rendered
  artifacts under the exports prefix are derived PII and are deleted with the run
  they were rendered from, in addition to expiring on their own TTL.
- **LLM cost**: **zero change.** No prompt, node, model call, or model-output
  field is touched. Exporting a document the writer already produced is
  arithmetic and typesetting.
- **PII**: this change moves résumé text to a **new compute surface**, which is
  the fact that governs its design. The render service is stateless and holds
  nothing after a response; it is not publicly reachable and accepts only the
  API's service identity; it writes no résumé text to a log or a span; and the
  artifacts it produces are private objects with a TTL, never public URLs. The
  browser it runs is given content directly and is never pointed at a URL, so no
  credential and no session ever enters it.

## Non-goals

- **No change to what a template looks like**, beyond what shipping the fonts
  necessarily changes. No template is redesigned, and no new template is added.
- **No `.docx`.** It stays listed and unavailable.
- **No LaTeX.** The separately deployed TeX service remains its own change.
- **No client-side PDF generation.** A second renderer in the browser would be a
  second definition of the document, which is the thing this change exists to
  prevent.
- **No rendering by loading the app's own URL.** Pointing a headless browser at
  the signed-in application would put a credential inside the browser and make
  the export depend on the SPA booting. The service renders components, not a
  session.
- **No metering.** Export makes no model call; the entitlement already decides
  who may export.
