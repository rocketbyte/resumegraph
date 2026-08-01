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

- **A new stateless render service, `apps/render`.** It receives a résumé, its
  presentation, and a template id; it renders the shared template components to
  HTML, loads them into headless Chromium with the same stylesheets and the same
  fonts, and returns a PDF with a **real text layer** — selectable, and
  extractable by an ATS.

- **The templates move to a shared library.** `libs/resume-templates` holds the
  template components, their stylesheets, the page geometry, and the paginator,
  so that `apps/web` and `apps/render` render from **one source**. This is the
  whole mechanism of the guarantee; everything else is delivery.

- **The screen and the PDF paginate with the same code.** The paginator that
  decides where a sheet ends in the editor is the paginator that runs in the
  render service before printing. The two differ by one parameter — the gap
  drawn between sheets on screen is zero on paper — and by nothing else.

- **The product ships its typefaces.** Each of the six catalog entries gains a
  bundled font file, chosen to be metric-compatible with the typeface it names
  where such a font exists. The same files are served to the browser and
  installed in the render container, so a résumé looks the same on the
  candidate's screen, on a colleague's screen, and in the downloaded file.
  **This can change where an existing résumé's page break falls**, because the
  document is no longer drawn in whatever font the reader's machine substituted.

- **A new endpoint, `POST /runs/:id/export`.** Owner-scoped, entitlement-gated on
  the `template_export` grant that already gates the export control, and
  **unmetered** — it makes no model call. The API calls the render service
  through a new `DocumentRenderer` port; the service itself is not publicly
  reachable and accepts only authenticated service-to-service calls.

- **Rendered PDFs are cached and expire.** A render is keyed by a hash of exactly
  what determines the output — résumé, overlay, template, style, formats, and the
  renderer's own version — and stored in Cloud Storage. Re-downloading an
  unchanged résumé returns the stored file without starting a browser; changing
  one character produces a different key and a new render.

- **The editor's Download menu keeps its shape and changes what PDF means.** The
  entry now downloads the server-rendered file. The plain-text export is
  unchanged. `.docx` is still listed as unavailable, because it still is.

- **The print path stays**, as the browser's own "print this page" and not as the
  product's export. It is no longer described as page-accurate, because the file
  the product produces now is.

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

- **New**: `apps/render` (Node + headless Chromium, containerized, deployed to
  Cloud Run — the same "separately deployed, stateless" shape the roadmap already
  reserves for the LaTeX service); `libs/resume-templates`;
  `DocumentRenderer` port in `libs/core` (`domain-ports`); an HTTP adapter for it
  in `apps/api`.
- **Moved**: `apps/web/src/features/template/templates/**`, `nodes/**`,
  `PagedSheet`'s measurement, and the page geometry, from `apps/web` into
  `libs/resume-templates`. The editor's own surfaces — the rail, the toolbar, the
  download menu, `useDesignerState` — stay in `apps/web`, because they are the
  application, not the document.
- **Boundaries**: a new `scope:templates` tag depending only on `scope:core` and
  `scope:design`; `scope:web` and a new `scope:render` may depend on it. The
  render service may not import Firebase or the API.
- **Config**: a Cloud Run service and its deploy step; the API gains the render
  service's URL as non-secret runtime configuration; a Storage prefix for
  rendered artifacts with a lifecycle rule.
- **Dependencies**: Puppeteer (or `playwright-core`) and a Chromium build, in
  `apps/render` only. **`@react-pdf/renderer` is never introduced** — the
  roadmap's earlier plan for it is dropped, with the reason recorded here.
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
