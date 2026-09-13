# import-resume-document

## Why

The blank page is the only way into the editor, and it starts by asking the candidate to type
a résumé they already have.

`NewDocumentCard` mints a run whose `result` is `blankTailoredResume(name)` — every field empty but
the name. For somebody whose résumé exists as a PDF, the product's answer is: retype it. That is
the single largest piece of work the product asks of a new user, and it asks for it before they
have seen anything the product does.

The machinery to avoid it is **already built and already tested**, for a different screen:

- `POST /intake/resume` takes a PDF, stores it owner-scoped, and extracts its text — including the
  hyperlinks a PDF's text content does not carry.
- `profile_structurer` turns résumé text into a `ResumeObject`, routed to the cheap extractor tier,
  under a prompt that forbids rewriting: _"This is a TRANSCRIPTION task, not a writing task."_

`/global-resume` uses both to build the career record. The documents screen uses neither.

## What Changes

- **A second way to start a document: from a résumé the candidate already has.** Upload a PDF (or
  paste text), and the new document opens in the editor with the name, contact, links, summary,
  skills, experience, education and certifications already filled in.

- **One tile, which asks which way.** The head of the grid stays a single offer however many ways
  in there turn out to be. Built as a second tile first and changed by request; the objection that
  made a modal wrong is answered by RENAMING the tile — it said "Blank resume — start from scratch",
  and a control promising blank that then asks whether blank was meant is a press carrying no
  information. Named for the question, asking one is honest.

- **`POST /runs/import`** creates the document from extracted text. It reuses `POST /intake/resume`
  unchanged for the file handling, so this change adds no upload path, no storage decision and no
  second extractor.

- **It is metered as a `source_addition`** — the existing allowance for "hand us a document and we
  extract it", which is exactly this work at exactly this cost. Refused before the model is called
  when the allowance is spent, and released if the call fails.

- **The document is `scratch`, not `tailored`.** It was written for no posting, so it gets no match
  score, no gap report and no requirement audit — the same single absence the blank page already
  has. The import fills in the fields; it does not invent a job.

- **The two answers sit on one screen**, and the import half takes the file directly. Choosing
  "from an existing résumé" and choosing the file are one intention, and a dialog whose second step
  is a file picker is two dialogs wearing one title.

- **The writer's report stays empty.** `changes` and `still_missing` describe work a writer did, and
  no writer ran here. An import that claimed changes would be the product taking credit for
  transcription.

## Capabilities

### New Capabilities

None. Starting a document belongs to `resume-library`; the endpoint belongs to `runs-api`; the file
handling belongs to `resume-intake` and is used unchanged.

### Modified Capabilities

- `runs-api`: a document can be created from an existing résumé's text, metered and owner-scoped.
- `resume-library`: the section offers importing a résumé beside starting a blank one.
- `resume-intake`: PDF extraction preserves the document's line structure. Found by importing a
  real résumé: `unpdf`'s `extractText` returns a page as one flat string, so a 500-character résumé
  arrived as ONE line with the name, the headline, the contact line and every section heading run
  together. The model given that took the candidate's city as their name and attached no bullets to
  their only role. The positions were always there — the link recovery in the same adapter already
  reads each item's transform — so the fix is to use them. **This is not confined to importing:**
  every tailoring run has been reading résumés through the same flattening.

## Impact

- **Code.** `libs/core`: `ImportRunRequestSchema` in `runs-contract`. `apps/api`: one route on
  `runs.ts`, wired to the `profileStructurer` already in the composition root. `apps/web`: an
  `ImportResumeCard` tile beside `NewDocumentCard`, a dialog over the existing `Dropzone`, and one
  client method.
- **Ports and adapters.** None added. `ResumeExtractor`, `ResumeFileStore`, `LlmPort` and `RunStore`
  are all already wired; this composes them.
- **Cost.** **One extractor-tier call per import** — the same single call `profile_structurer`
  already costs on the record path, on the cheapest model tier, and no more. Metered BEFORE the
  call. A tailoring run remains three calls and a separate allowance: exhausting imports must not
  consume the tailoring the plan advertises, which the meter already guarantees by keeping the two
  allowances independent.
- **PII.** A résumé is the densest personal data the product holds, and this adds **no new kind** of
  it. The uploaded file is stored by the intake path that already stores it, under the same
  owner-scoped key; the extracted text is stored on the run record exactly as `resume_text` is for
  every tailored run, and is deleted by the same `RunStore.remove` under the same retention window
  `pii-retention-deletion` (#28) owns. The structured result is the same `ResumeObject` every
  document already holds. **Nothing reaches observability**: the span records the run id, the
  outcome and a count of entries — never a name, an employer, a title or a bullet, under the
  standing rule that attributes are bounded scalars.

## Non-goals

- **DOCX.** `SUPPORTED_RESUME_TYPES` is `text/plain` and `application/pdf`, and the extractor
  handles those two. Word support needs a parser dependency and is its own change. It is **named**
  rather than left to be discovered, which is the rule `DownloadMenu` already follows for `.docx`
  export: the picker says which formats it takes, and a Word file is refused with that sentence
  rather than a generic failure.
- **Populating the career record.** Decided deliberately, and it is the one real cost of this
  change: a candidate can now hand the product their résumé and still have an empty record, so the
  next tailoring run asks for the same file again. Converging the two upload paths means merge
  review for a record that already has content, which is a larger change; this one stays a
  document.
- **Improving the résumé on the way in.** The structurer transcribes and is told in the strongest
  terms not to rewrite. An import that quietly polished the wording would be writing without being
  asked, on a document the candidate believes is theirs.
- **Tailoring it during import.** No posting is involved, so there is nothing to tailor against.
  Tailoring an imported document afterwards is the existing flow.
- **Reviewing the extraction before the document is made.** The editor IS the review: the candidate
  lands in it with every field editable, which is a better correction surface than a read-only diff.
- **A new allowance.** Imports draw on `source_additions`, which is the same work and the same
  price. A third metered operation would touch the plans, the usage view and the billing copy for
  no difference the candidate can see.
