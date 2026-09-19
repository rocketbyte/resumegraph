# cover-letter-pdf-export — Design

## 1. The same renderer, because a letter is a document

The alternative was the browser's own print dialog on the letter view. It was rejected: printing
from the app prints the application around the letter, there is no file to attach to an email, and
the product already runs a renderer whose whole purpose is turning a document into a file.

`RenderDocumentRequest` therefore becomes `ExportPayload`, which is a resume **or** a letter, and
the bundle draws whichever it is handed. The route, the cache, the retry and the response are one
path used twice — `deliver()` — so a letter cannot drift from a resume on ownership, entitlement
or what a failure leaves behind.

## 2. One definition of the page

`LetterDocument` lives beside the templates. The letter view on screen and the export draw the same
component and the same stylesheet, so what is downloaded is what was shown.

## 3. No paginator for a letter

A resume is paginated by measurement, and the bundle waits for the layout to settle. A letter is
one flowing column: the browser's own page breaking is correct for it, so the bundle waits for
`document.fonts.ready` and reports one page.

The margins then have to belong to the PAGE rather than to the letter's box, or a second sheet
would start at its very top edge. A named `@page letter { margin: 1in }` with the padding dropped
in print does this. Verified by rendering a two-page letter in Chromium: both sheets carry the
inch, and no paragraph is split across the break.

## 4. A bundled face

The letter was set in the app's serif, which the render host does not have. It is set in Gelasio —
already inlined in the bundle for the templates — so the exported file embeds the same face the
screen shows. `pdffonts` reports `Gelasio-Regular` and `Gelasio-Bold`, embedded and subset.

## 5. Failure

The resume export falls back to `window.print()` when a render fails, because that is what the
button did before the renderer existed. A letter has no such history and printing the app around
it would be worse than nothing, so a failure says so. A refusal (`not_entitled`) is reported as
what it is, and never retried into a print.
