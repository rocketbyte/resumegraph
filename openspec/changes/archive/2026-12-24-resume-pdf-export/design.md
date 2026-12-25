## Context

The export has been the product's unfinished edge since #29. The editor draws a
Letter page with real page geometry and a print stylesheet, and then hands the
candidate to `window.print()` — a dialog whose output depends on their browser,
their driver's margin defaults, and a headers-and-footers checkbox they may not
notice. Nothing on the server can produce the document at all, so there is no
export from an API, no attachment, no artifact.

The roadmap's answer was `@react-pdf/renderer`: author every template a second
time in react-pdf primitives, and bind the two authorings with a fidelity test.
That trade is worth naming precisely, because it was reasonable when it was
written. It buys an export that runs inside the existing function, with no new
service and no browser. It costs a **permanent second definition of every
template** — a flexbox subset instead of CSS, its own font handling, its own text
measurement, its own pagination — which means the two renderings can only ever be
_compared_, never _identical_, and every future template change is two edits with
a drift check in between. The requirement here is that the downloaded file **is**
the rendered document, so the second authoring is not a cost worth paying for a
result it cannot produce.

Rendering the same DOM in a real engine inverts that: one authoring, one
stylesheet, one paginator, and a browser to run somewhere. The third of those is
an operational problem rather than a product one, which is why the decision below
is to take the browser as a pinned, stock dependency instead of writing a service
around it.

Two constraints shape everything below. The resume is dense PII, so a new compute
surface that touches it has to justify its exposure. And the document's fonts are
currently the **reader's**, not the product's — six system stacks, resolved
differently on every operating system — so "identical" is not reachable until the
product ships the typefaces it names.

## Goals / Non-Goals

**Goals:**

- The PDF is produced by the same components, the same stylesheets, the same page
  geometry and the same paginator as the on-screen document.
- The PDF carries a real text layer, extractable by an ATS.
- The same resume renders the same way on any machine, in any browser, and on the
  server.
- The resume reaches the renderer over a private path, and the renderer keeps
  nothing.
- An unchanged resume is not re-rendered.

**Non-Goals:**

- A second renderer of any kind, in the browser or on the server.
- Rendering by driving the signed-in application in a browser.
- Metering, pricing, or a new entitlement. `template_export` already exists and
  is already honoured.
- `.docx`, LaTeX, or any format beyond PDF and the existing plain text.

## Decisions

### 1. Headless Chromium over `@react-pdf/renderer` — as a dependency, not as code

The export builds one **self-contained** HTML document — the shared template
components, their stylesheets, the selected typeface's woff2 files and the
paginator all inlined, so the document has no external reference and the printing
browser makes no network request — and posts it to a headless-Chromium service,
which returns the PDF. The engine that laid out the document in the editor is the
engine that lays it out for the file.

The document carries the components as a **browser bundle** rather than as
server-rendered markup, and the reason is pagination specifically. The components
do server-render — that was checked, not assumed. But `PagedSheet` decides where
a page ends by measuring the laid-out document, and `pagination.ts` already
records why that cannot leave a browser: every measurement outside one is zero.
Server-rendered markup would arrive unpaginated, with the breaks left to
Chromium's own `break-*` rules — the exact divergence this change exists to
remove — and paginating it would mean reimplementing the measuring half of
`PagedSheet`, a second copy of the one piece of code the guarantee rests on. So
the renderer's browser runs the real paginator instead.

_Alternative — `@react-pdf/renderer` (the roadmap's earlier plan)._ Rejected as
above: a second authoring of every template can be measured for drift but cannot
be identical, and it makes each template change two changes forever.

**The service is stock [Gotenberg](https://gotenberg.dev)** — the official
`gotenberg/gotenberg:8-chromium-cloudrun` image, MIT, pinned by digest — and not
a Puppeteer server of our own. This is the decision that separates a renderer
that works from one that keeps working, so the reasoning is worth stating in
full.

Everything hard about running a browser in production is operational, not
product: `/dev/shm` sizing (the most common cause of a mid-render "Target
closed"), reaping Chrome's forked helpers before they exhaust PIDs, recycling a
process that leaks across renders, a liveness check that proves the _browser_
responds rather than that Node does, a timeout ladder where each layer is
shorter than the one outside it, and shedding load instead of queueing into a
timeout. None of that is a resume problem. Writing it here means owning a class
of bug that returns no product value, and discovering each item of the list in
production.

Gotenberg has solved that list, is used in production widely, and publishes an
image **preconfigured for Cloud Run's lifecycle**. It also supplies, as request
parameters, three things this change would otherwise have had to build:
`failOnConsoleExceptions` (a template that throws returns an error instead of a
silently broken resume), `generateTaggedPdf` (the structured text layer an ATS
reads), and `waitForExpression` (the paginator signalling that it has finished —
see decision 3). Its stock image ships DejaVu, Noto CJK and Noto colour emoji, so
a name in a script outside the shipped subsets renders as glyphs rather than as
tofu.

What is given up is fine-grained control of the browser. Against the option
surface above, nothing this change needs is missing, and `renderer_version` folds
in the pinned image digest so the engine cannot move underneath a cached
artifact.

_Alternative — a Puppeteer service of our own (`apps/render`)._ Rejected: it is
the same architecture with the operational list above moved from a dependency
into our backlog.

_Alternative — a hosted HTML-to-PDF API (PDFShift, DocRaptor, Browserless
cloud)._ Rejected on the constraint that governs this change: it sends resume
text out of the project. It is also two to three orders of magnitude more
expensive per document than running the same engine ourselves.

_Alternative — a headless browser pointed at the app's own URL._ Rejected on two
grounds. It requires a credential inside the browser, which puts a session token
on a surface whose whole job is executing untrusted-shaped content. And it makes
the export depend on the SPA booting, authenticating and fetching — a slow,
failure-prone path to render a document the API already holds. Content is pushed
into the page; the page never reaches out.

_Alternative — client-side PDF generation._ Same objection as react-pdf, plus it
cannot serve an API, an email, or a share link.

### 1b. There is no `apps/render`

Once the browser tier is a stock container, a service of ours in front of it
would do exactly two things: `renderToStaticMarkup` and one HTTP call. Both are
pure CPU and milliseconds, and both already have a home — `apps/api` is where
the run, the presentation, the ownership check and the entitlement already live.
A separate deployable for them buys a second thing to build, deploy, monitor and
keep in version lockstep with the templates, and buys no isolation, because
there is no browser in it to isolate.

The objection this used to answer was real and is now gone. A browser inside
`apps/api` would be unacceptable: that function runs at `concurrency: 8` with
600-second timeouts, so one Chromium OOM would take down seven unrelated
in-flight requests, some of them mid-writer. That argument is specifically about
a _browser_, and no browser runs in the API. Building an HTML string does not
have that failure mode.

So the shape is: `apps/api` builds the document, a `DocumentRenderer` port
describes "document in, PDF out", and its adapter posts to Gotenberg. Two
deployables instead of three, and the new one contains none of our code.

### 2. `libs/resume-templates` — one source, two consumers

The guarantee is not "we test that they match"; it is "there is only one of
them". The template components, their CSS, the page geometry and the paginator
move into a library that `apps/web` and `apps/api` both depend on. The web app
keeps everything that is _application_ rather than _document_: the rail, the
formatting toolbar, the download menu, `useDesignerState`, the route.

The library carries a new `scope:templates` tag, may depend only on `scope:core`
(the resume schema and the catalogs) and `scope:design` (the token layer), and is
barred from importing Firebase, Hono, or any server SDK — the same discipline
`libs/core` and `libs/agents` already have.

Its consumers are `scope:web` and — this is the change's one boundary widening —
`scope:api`, which gains React server rendering and the template stylesheets.
That edge is stated deliberately rather than left to surface as a lint failure.
The rule it bends is that frameworks and SDKs stay out of the domain, and
`libs/resume-templates` carries neither; what the boundary was really protecting
the API from was a browser on its instances, and no browser runs there. There is
no `scope:render`, because there is no `apps/render` (decision 1b).

This is the change's largest mechanical risk and its entire load-bearing idea. It
is sequenced first for that reason.

### 3. The paginator runs on both sides, and differs by one number

The editor decides where a page ends by measuring: blocks that would straddle a
boundary get pushed to the next sheet. On paper the browser makes that decision
itself, from `break-*` rules, and the two decisions can disagree — which is the
one way this design could still produce a PDF that does not match the screen.

So the **same measurement runs in the page, before printing**. The paginator is
a pure function over measured rectangles plus a geometry description, exported
from `libs/resume-templates`; the only difference between the two callers is the
gap between sheets, which is `--sheet-gap` on screen and zero on paper. Chromium
then prints a document whose blocks already begin exactly where the sheets begin,
with `@page { margin: 0 }` so nothing shifts underneath them.

Mechanically, the document carries the real `PagedSheet` — not a description of
it — as an inlined browser bundle, and a small driver that waits for the fonts,
waits for the layout to stop moving, and then sets a flag. The render request
carries `waitForExpression` naming that flag, so the page is printed when
pagination has finished rather than after a guessed delay. The driver is the one
piece of code that exists only for the export, and it decides nothing about
pagination: it waits. `failOnConsoleExceptions` covers the case where it throws,
so the export fails loudly instead of returning a resume that silently paginated
as one long page.

This depends on `editor-performance` (#34) having made the page geometry a single
CSS-side definition; without that, the service would be re-stating the numbers
and the guarantee would be a coincidence.

### 4. The product ships its typefaces

`DOCUMENT_FONTS` names six typefaces as system stacks, so the document is drawn
in whatever the reader's machine substitutes — a resume set in "Calibri" already
renders in Carlito on Linux, Candara on some Windows installs, and a fallback
sans on macOS. A server render cannot match a screen whose font it does not know,
and two candidates' screens do not match each other today either.

Each catalog entry therefore gains a bundled, self-hosted font file, preferring a
**metric-compatible** libre face where one exists, so a document set in it keeps
the line breaks the named typeface would have produced:

| Catalog entry | Shipped face   | Why                                                        |
| ------------- | -------------- | ---------------------------------------------------------- |
| `helvetica`   | TeX Gyre Heros | A true Helvetica metric clone (GUST, LPPL 1.3c)            |
| `arial`       | Arimo          | Arial-metric (Chrome OS core fonts)                        |
| `calibri`     | Carlito        | Calibri-metric                                             |
| `georgia`     | Gelasio        | Georgia-metric                                             |
| `garamond`    | EB Garamond    | No metric standard exists for Garamond; this is the design |
| `times`       | Tinos          | Times New Roman-metric                                     |

**`helvetica` was specified as Nimbus Sans, and is not.** Nimbus Sans (URW, via
Artifex's `urw-base35`) is AGPL v3 with an exception permitting the font to be
included "in a Postscript or PDF file" — the PDF path only. Serving it to a
browser as a webfont distributes the font program itself, which that exception
does not reach, and this decision serves the same file to both sides on purpose.
TeX Gyre Heros is GUST's derivative of that same Nimbus Sans under the LaTeX
Project Public License 1.3c, which permits redistribution: the same Helvetica
design and the same Helvetica metrics, without the conflict. It is preferred over
the obvious OFL alternative, Liberation Sans, because Liberation Sans and Arimo
are the same Arial design — choosing it would make `helvetica` and `arial` render
identically and turn six catalog entries into five distinct documents.

The same files are served to the browser as webfonts and installed into the
render container, so screen and file resolve the same face. The stacks stay in
the catalog as the fallback behind the shipped face, so a font that fails to load
degrades to today's behaviour rather than to nothing.

**This changes how existing resumes render.** A document previously drawn in real
Georgia is now drawn in Gelasio; the metrics match, so line breaks should hold,
but "should" is not "do", and a saved resume's pagination can shift by a line.
That is the price of the guarantee, and it is stated in the proposal rather than
discovered by a candidate. Nothing stored changes: this is presentation.

_Alternative — detect the reader's fonts and match the server to them._ Would
make every export a different document and defeat the purpose.

### 5. The API owns the endpoint; the service is private

`POST /runs/:id/export` sits in `apps/api` beside every other owner-scoped route,
because that is where authentication, ownership and the `template_export`
entitlement already live. It loads the run and its presentation from Firestore,
builds the self-contained document, and calls a `DocumentRenderer` port; the
adapter for that port posts to Gotenberg with a Google-signed identity token, and
the service allows only the API's service account. The render service is never
reachable from the internet, holds no credentials of its own, and never learns
who the candidate is — it receives a document and returns a file. It cannot
learn more than that: because the document is self-contained, the renderer
resolves no URL and reaches nothing.

The port is declared in `libs/core` (`domain-ports`), so `apps/api` depends on an
interface and the HTTP/Cloud Run specifics stay in the adapter. Unmetered, by the
same reasoning the presentation endpoint is unmetered: no model call happens.

### 6. A render is cached by what determines it

Starting a browser is the expensive part, and most exports are re-downloads of a
document nobody changed. The cache key is a hash over exactly the inputs that
determine the bytes — the resume object, the overlay, the template id, the
document style, the field formats, and a **renderer version** the service
declares. Anything else in the key would cause needless re-renders; anything less
would serve a stale file. Bumping the renderer version — a template edit, a font
change, a Chromium upgrade — invalidates every cached artifact at once, which is
the correct behaviour and the reason the version is in the key rather than
implied.

Artifacts live under a private `exports/{owner}/…` prefix with a lifecycle rule,
and are returned to the browser through a short-lived signed URL. They are
derived PII: #28's deletion path gains them, and the TTL means an abandoned
export expires on its own.

### 7. What the print path becomes

`window.print()` stays reachable as the browser's own print, and stops being
described as page-accurate — the claim moves to the thing that can now support
it. It also becomes the export's **automatic fallback**: when a render cannot be
produced, the Download menu offers the print path rather than dead-ending.

Stacked with the cache, that leaves the export with no hard-fail state. An
unchanged resume downloads with the renderer entirely offline, because its
artifact is already stored. A changed one degrades to the path that was the
whole export before this change. The service being down is a slower, worse
export — not a broken product.

### 8. What the deployment is configured to survive

The service is stock, so the production decisions are configuration, and they are
recorded here rather than discovered under load:

- **1 vCPU, 2 GiB, `--concurrency=1`.** A render saturates a core, so stacking
  two on one instance makes both slower and pushes both toward the timeout;
  Cloud Run scales horizontally instead. 2 GiB rather than the 1 GiB Gotenberg's
  minimum suggests, because Chromium's shared memory lands in a tmpfs that is
  charged against the instance's RAM.
- **`--max-instances` set explicitly.** It is the cost ceiling and the blast
  radius at once; the default of 100 is neither. Export is entitlement-gated, so
  the population that can reach it is already bounded.
- **`--min-instances=0`, with startup CPU boost.** Cloud Run's request-based
  billing charges CPU and memory only while a request is in flight, so an idle
  renderer costs nothing and a warm one is free between exports. Cold start —
  a few seconds — is absorbed by the cache, by a warm-up ping when the editor
  opens, and by the fact that a download is a wait the candidate has already
  accepted. `--min-instances=1` is the escape hatch if a measured p99 says
  otherwise; it is the one line item here that costs real money, so it is not
  taken on speculation.
- **A timeout ladder, each layer shorter than the one outside it**: the render
  request, then the service's request timeout, then the adapter's. Without the
  ordering a stuck render holds an instance for Cloud Run's full default.
- **One retry, on a fresh request, then fail.** A document that hangs the layout
  engine must not be retried indefinitely; the failure carries the template id
  and the document hash, never the text.
- **The image is pinned by digest, not by tag.** A floating tag means the same
  resume prints differently one Tuesday, silently. The digest is part of
  `renderer_version`, so an engine change invalidates cached artifacts by the
  same mechanism a template change does — and a rollback restores the previous
  cache intact, because the old key was never overwritten.

## Risks / Trade-offs

- **A container with Chromium is the most expensive thing in a stack chosen for
  costing nothing when idle** → Only with `min-instances > 0`, which this does not
  take. Cloud Run bills CPU and memory only while a request is in flight, so an
  idle renderer costs nothing and a warm one is free between exports; the cache
  means most downloads start no browser at all. At roughly a second of one vCPU
  per render, the free tier covers tens of thousands of exports a month, and the
  standing cost is image storage and the cached artifacts. Cold start is seconds,
  and a first export is a download the candidate already expects to wait for.
- **Depending on Gotenberg means depending on someone else's release cadence** →
  The image is pinned by digest, so an upstream change reaches production only
  when it is taken deliberately, and `renderer_version` makes taking it invalidate
  the cache. The dependency is MIT-licensed and self-hosted inside the project,
  so there is no vendor with access to a resume and no service that can be
  withdrawn; the escape hatch, if it were ever needed, is to write the browser
  service the earlier draft described, behind the same unchanged port.
- **A stock service cannot be extended if a template needs something it does not
  expose** → The `DocumentRenderer` port is where that would be absorbed, and
  every capability this change needs — CSS page sizing, backgrounds, tagged PDFs,
  waiting on an expression, failing on a console exception — is a request
  parameter today.
- **Shipping fonts can shift an existing resume's page breaks** → Metric-
  compatible faces are chosen wherever one exists precisely to bound this, the
  stacks remain as fallbacks, and the change is stated up front. A shift is
  visible in the editor before it is in a file, because both sides now use the
  same fonts.
- **Moving the templates into a library could break the editor invisibly** → The
  move is sequenced first, as a pure move with no behaviour change, and the
  existing editor suite runs against it before anything renders on a server.
- **Chromium's layout could still differ from the candidate's browser** → It is
  the same engine as Chrome and near-identical to every Chromium-derived browser;
  for Safari and Firefox users the file becomes the authority, which is what a
  downloaded document should be. Shipping the fonts removes the largest remaining
  source of divergence.
- **A new surface handling resume text widens the PII boundary** → It is private,
  stateless, credential-free, logs no payload, and is the minimum surface that can
  produce the artifact. Because the document it receives is self-contained, the
  renderer resolves no URL and reaches nothing outside itself. The alternative
  that avoids it entirely — a second authoring — was rejected for fidelity, not
  for privacy, and would have handled the same text in the same function.
- **The API gains React server rendering and the template stylesheets** → A
  deliberate boundary widening, argued in decision 2. It adds string building, not
  a runtime: no browser, no SDK, and a cost measured in milliseconds. The
  alternative was a third deployable whose entire job was that string.
- **The cache could serve a file from a template version that no longer exists**
  → The renderer version is in the key, so it cannot.

## Migration Plan

Nothing migrates. No stored document, endpoint contract, collection or index
changes shape; the export endpoint and the exports prefix are additive. Rollback
is: stop calling the endpoint, and the Download menu's PDF entry returns to the
print path — which is why that path is kept working rather than deleted.

Order of work is the risk order: move the templates into the library (no
behaviour change), ship the fonts — **all** of them, including the two template
display faces, since a face the renderer does not have makes the fidelity tests
measure the wrong thing — then the document builder against fixtures, then the
port and its adapter, the endpoint, the cache, and the menu entry last, so the
candidate-facing switch happens only when everything behind it is proven.

## Open Questions

- Whether the render service should also produce the plain-text export, so that
  every artifact the product hands out comes from one place. It is a pure
  function over the resume today and works, so this change leaves it alone.
- Whether a future share link should serve a rendered artifact directly. It would
  need a public-object story that this change deliberately does not open.
