# imported-resume-links

## Why

A candidate uploads a résumé where "GitHub" is a hyperlink. The address is lost before anything
reads it.

`extractText` calls `unpdf`'s text extractor, which returns the page's **text content**. A PDF's
hyperlinks are not text content — they are `/Annots` entries carrying a `/URI` action and a
rectangle. Nothing in this system reads them, so the URL is discarded at the boundary and every
later stage is working from a document that no longer contains it.

Measured against a PDF whose word "GitHub Profile" is a link to `https://github.com/ada-lovelace`:

```
extractText()        → "GitHub Profile"                       the address is gone
getAnnotations()     → { url: "https://github.com/ada-lovelace",
                         rect: [20, 95, 120, 115] }           the address, and where it sat
getTextContent()     → { str: "GitHub Profile", x: 20, y: 100 }   the words, and where they sat
```

The annotation does **not** carry the anchor text — `contents` is undefined on a Link. What it
carries is a rectangle, and the text items carry positions, so the words under a link are recovered
by intersecting the two. Both calls read the file the extractor was already handed.

The consequence reaches the product's central claim. `ResumeObject.links` can only be populated
from what the writer can see, so today it is filled — when it is filled at all — from a URL the
candidate happened to also type as visible text. Where they did not, the writer either omits the
link or reconstructs one, and reconstructing an address is inventing it.

It also wastes work already done: the templates now render `links[]` as real anchors that survive
export to PDF, so a recovered address would reach an employer as something they can follow.

## What Changes

- **The PDF extractor reads link annotations** alongside text, and appends what it found to the
  extracted text as a clearly-labelled block. The block names the anchor text and its address, so
  the writer sees the same fact a human reader of the original would.

- **The address is the document's own.** Nothing is guessed, normalised or resolved. An annotation
  whose target is not `http`/`https` is dropped rather than repaired — `isSafeLinkTarget` already
  defines that boundary and this reuses it rather than inventing a second rule.

- **No schema moves.** `resume_text` already travels from intake to the run to the writer, and it
  is never displayed — `useRun` posts it straight back to `createRun`. Threading a parallel
  `links[]` through the intake response, the run contract and the writer's input would be three
  schema changes to carry a fact the text can already hold.

- **Plain-text uploads are unchanged.** A `.txt` résumé has no annotations to read; its URLs are
  already visible text, which is the state this change puts PDFs into.

## Impact

- **Capabilities.** `resume-intake` (MODIFIED — extraction recovers link targets).
- **Ports.** None. `ResumeExtractor.extractText` keeps its signature; the adapter reads more of
  the file it was already given.
- **LLM spend.** A few dozen tokens of appended text per run. No extra call.
- **PII.** A link a candidate published on their own résumé, carried no further than the résumé
  text already goes, and deleted with it. No new store, no new identifier, and the product never
  fetches the address.
- **Not in scope.** DOCX, which is still unsupported at the boundary; and inline links — this
  recovers a document's links as a list, not as spans inside a sentence, matching what
  `ResumeObject.links` can hold.
