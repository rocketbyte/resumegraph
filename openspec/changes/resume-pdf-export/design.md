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
stylesheet, one paginator, and a container that costs money to run.

Two constraints shape everything below. The résumé is dense PII, so a new compute
surface that touches it has to justify its exposure. And the document's fonts are
currently the **reader's**, not the product's — six system stacks, resolved
differently on every operating system — so "identical" is not reachable until the
product ships the typefaces it names.

## Goals / Non-Goals

**Goals:**

- The PDF is produced by the same components, the same stylesheets, the same page
  geometry and the same paginator as the on-screen document.
- The PDF carries a real text layer, extractable by an ATS.
- The same résumé renders the same way on any machine, in any browser, and on the
  server.
- The résumé reaches the renderer over a private path, and the renderer keeps
  nothing.
- An unchanged résumé is not re-rendered.

**Non-Goals:**

- A second renderer of any kind, in the browser or on the server.
- Rendering by driving the signed-in application in a browser.
- Metering, pricing, or a new entitlement. `template_export` already exists and
  is already honoured.
- `.docx`, LaTeX, or any format beyond PDF and the existing plain text.

## Decisions

### 1. Headless Chromium over `@react-pdf/renderer`

The export renders the shared template components with
`renderToStaticMarkup`, loads that HTML into headless Chromium with
`page.setContent`, and prints it with `page.pdf`. The engine that laid out the
document in the editor is the engine that lays it out for the file.

_Alternative — `@react-pdf/renderer` (the roadmap's earlier plan)._ Rejected as
above: a second authoring of every template can be measured for drift but cannot
be identical, and it makes each template change two changes forever.

_Alternative — a headless browser pointed at the app's own URL._ Rejected on two
grounds. It requires a credential inside the browser, which puts a session token
on a surface whose whole job is executing untrusted-shaped content. And it makes
the export depend on the SPA booting, authenticating and fetching — a slow,
failure-prone path to render a document the API already holds. Content is pushed
into the page; the page never reaches out.

_Alternative — client-side PDF generation._ Same objection as react-pdf, plus it
cannot serve an API, an email, or a share link.

### 2. `libs/resume-templates` — one source, two consumers

The guarantee is not "we test that they match"; it is "there is only one of
them". The template components, their CSS, the page geometry and the paginator
move into a library that `apps/web` and `apps/render` both depend on. The web app
keeps everything that is _application_ rather than _document_: the rail, the
formatting toolbar, the download menu, `useDesignerState`, the route.

The library carries a new `scope:templates` tag, may depend only on `scope:core`
(the résumé schema and the catalogs) and `scope:design` (the token layer), and is
barred from importing Firebase, Hono, or any server SDK — the same discipline
`libs/core` and `libs/agents` already have. `apps/render` gets `scope:render` and
may depend on `scope:templates` and `scope:core`, and on nothing else internal.

This is the change's largest mechanical risk and its entire load-bearing idea. It
is sequenced first for that reason.

### 3. The paginator runs on both sides, and differs by one number

The editor decides where a page ends by measuring: blocks that would straddle a
boundary get pushed to the next sheet. On paper the browser makes that decision
itself, from `break-*` rules, and the two decisions can disagree — which is the
one way this design could still produce a PDF that does not match the screen.

So the render service runs the **same measurement**, in the page, before printing.
The paginator is a pure function over measured rectangles plus a geometry
description, exported from `libs/resume-templates`; the only difference between
the two callers is the gap between sheets, which is `--sheet-gap` on screen and
zero on paper. Chromium then prints a document whose blocks already begin exactly
where the sheets begin, with `@page { margin: 0 }` so nothing shifts underneath
them.

This depends on `editor-performance` (#34) having made the page geometry a single
CSS-side definition; without that, the service would be re-stating the numbers
and the guarantee would be a coincidence.

### 4. The product ships its typefaces

`DOCUMENT_FONTS` names six typefaces as system stacks, so the document is drawn
in whatever the reader's machine substitutes — a résumé set in "Calibri" already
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

**This changes how existing résumés render.** A document previously drawn in real
Georgia is now drawn in Gelasio; the metrics match, so line breaks should hold,
but "should" is not "do", and a saved résumé's pagination can shift by a line.
That is the price of the guarantee, and it is stated in the proposal rather than
discovered by a candidate. Nothing stored changes: this is presentation.

_Alternative — detect the reader's fonts and match the server to them._ Would
make every export a different document and defeat the purpose.

### 5. The API owns the endpoint; the service is private

`POST /runs/:id/export` sits in `apps/api` beside every other owner-scoped route,
because that is where authentication, ownership and the `template_export`
entitlement already live. It loads the run and its presentation from Firestore
and calls a `DocumentRenderer` port; the Cloud Run adapter for that port attaches
a Google-signed identity token, and the service allows only the API's service
account. The render service is never reachable from the internet, holds no
credentials of its own, and never learns who the candidate is — it receives a
document and returns a file.

The port is declared in `libs/core` (`domain-ports`), so `apps/api` depends on an
interface and the HTTP/Cloud Run specifics stay in the adapter. Unmetered, by the
same reasoning the presentation endpoint is unmetered: no model call happens.

### 6. A render is cached by what determines it

Starting a browser is the expensive part, and most exports are re-downloads of a
document nobody changed. The cache key is a hash over exactly the inputs that
determine the bytes — the résumé object, the overlay, the template id, the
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

`window.print()` stays reachable as the browser's own print, but the export menu
stops calling it and stops describing it as page-accurate. The claim moves to the
thing that can now support it.

## Risks / Trade-offs

- **A container with Chromium is the most expensive thing in a stack chosen for
  costing nothing when idle** → Cloud Run scales to zero, so idle cost stays zero;
  the cache means most downloads never start a browser; and concurrency is capped
  so a burst queues rather than multiplying instances. Cold start is seconds, and
  a first export is a download the candidate already expects to wait for.
- **Shipping fonts can shift an existing résumé's page breaks** → Metric-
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
- **A new surface handling résumé text widens the PII boundary** → It is private,
  stateless, credential-free, logs no payload, and is the minimum surface that can
  produce the artifact. The alternative that avoids it entirely — a second
  authoring — was rejected for fidelity, not for privacy, and would have handled
  the same text in the same function.
- **The cache could serve a file from a template version that no longer exists**
  → The renderer version is in the key, so it cannot.

## Migration Plan

Nothing migrates. No stored document, endpoint contract, collection or index
changes shape; the export endpoint and the exports prefix are additive. Rollback
is: stop calling the endpoint, and the Download menu's PDF entry returns to the
print path — which is why that path is kept working rather than deleted.

Order of work is the risk order: move the templates into the library (no
behaviour change), ship the fonts (visible change, both surfaces at once), stand
up the service against fixtures, then the port, the endpoint, the cache, and the
menu entry last — so the candidate-facing switch happens only when everything
behind it is proven.

## Open Questions

- Whether the render service should also produce the plain-text export, so that
  every artifact the product hands out comes from one place. It is a pure
  function over the résumé today and works, so this change leaves it alone.
- Whether a future share link should serve a rendered artifact directly. It would
  need a public-object story that this change deliberately does not open.
