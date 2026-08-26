# imported-resume-links — tasks

## 1. Recover the links

- [x] 1.1 In the PDF branch of `resume-extractor.ts`, walk pages and collect `Link` annotations
      carrying a `url`.
- [x] 1.2 Keep only targets `isSafeLinkTarget` accepts, reusing the domain rule rather than
      writing a second one.
- [x] 1.3 Recover the anchor text by intersecting each annotation's `rect` with the positions of
      the items from `getTextContent()`. A link covering no text keeps its address and no label.
- [x] 1.4 De-duplicate: the same address linked from several places is one link.

## 2. Carry them in the extracted text

- [x] 2.1 Append a labelled block naming each link's words and address. Omit the block entirely
      when nothing was recovered, so a document without links extracts byte-identically to before.
- [x] 2.2 Keep `ResumeExtractor.extractText`'s signature — the port is unchanged.

## 3. Verification

- [x] 3.1 Unit-test against a generated PDF carrying a URI annotation: the address appears, the
      anchor words are named, and a `javascript:` target does not.
- [x] 3.2 Assert a PDF with no annotations extracts to exactly its text content.
- [x] 3.3 `openspec validate imported-resume-links --strict`.
- [x] 3.4 `pnpm nx run-many -t lint typecheck test build --all` green.
