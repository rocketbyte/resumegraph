## Context

The extension (#141) reads a posting on click and saves it through the API. It runs with
`activeTab` + `scripting` and one host permission (the API). Everything an application form needs
already exists on the server: the resume list (`GET /runs`), one resume's content (`GET /runs/:id`),
its PDF (`POST /runs/:id/export`, owner-scoped, rate limited, watermarked unless paid for), and the
submission record (`PUT /applications/:id/submission`, which links the resume and moves a saved
application to applied).

## Goals / Non-Goals

**Goals:** fill the contact fields of any common application form (Greenhouse, Lever, Ashby,
SmartRecruiters, careers pages built on standard inputs) and attach the tailored resume, in one
click, with no new permission and no server change; then record the submission in the tracker.

**Non-Goals:** submitting, answering screening questions, filling work history field by field,
LinkedIn Easy Apply, multi-page flows that load later steps after a submit (Workday) beyond the
step that is open.

## Decisions

### One self-contained function, injected on demand

`filler.ts` exports `autofill(request)`, run through `chrome.scripting.executeScript({ func,
args })` like the reader. The browser serialises `func`, so it uses nothing outside its own body.
It has two modes: `detect` (count the fields it would fill and whether there is a resume upload,
without touching the page) and `fill`. One function keeps the matcher identical in both modes:
what detect promises is what fill does.

**Alternative rejected:** a content script declared on job sites. It needs broad host permissions,
runs on pages the candidate never asked about, and triggers the Web Store's in-depth review.

### Matching: explicit signals first, conservative patterns, deny-list for everything else

Each visible, enabled, empty text-like input or textarea is described by its `autocomplete`
attribute, then the text of its label (`label[for]`, a wrapping label, `aria-labelledby`), its
`aria-label`, `placeholder`, `name` and `id`. `autocomplete` decides when present
(`given-name`, `family-name`, `name`, `email`, `tel`, `address-level2`, `organization`,
`organization-title`). Otherwise ordered patterns decide, and a field whose description mentions
anything outside the contact set — reference, emergency, manager, salary, sponsorship, visa, gender,
race, veteran, disability, why, cover letter — is skipped. A field already holding a value is never
changed. Selects, radios and checkboxes are never touched: those are the screening questions.

### Values that frameworks see

Forms built with React or Vue ignore a plain `value =` assignment. The filler sets the value
through the element prototype's own setter and dispatches `input`, `change` and `blur`, which every
framework listens to.

### The resume file

The popup fetches the PDF from the export route and passes it to the page as base64 (the only
shape `executeScript` arguments can take). In the page it becomes a `File` and is assigned to the
upload through a `DataTransfer`, then `input` and `change` are dispatched. The upload chosen is the
file input whose description mentions resume or CV; when there is exactly one file input and it is
not for a cover letter, that one. Without a `DataTransfer` (not in a real browser) nothing is
attached and the report says so.

### Values come from the resume being attached

`applicant.ts` derives the values from the chosen resume: the name split into first and last at the
first space, email, phone, location, links classified by host (linkedin.com, github.com, otherwise
the first other link as website), and the first experience entry as current title and company.
Using the attached resume rather than the career profile keeps the form and the file consistent.

### Recording the submission

After the candidate submits on the site, **I submitted it — mark as Applied** calls
`PUT /applications/:id/submission` with the resume's run id. When the posting is not tracked yet,
the application is created first from the page's posting (stage Saved), then the submission moves
it to Applied — the server's own rule, so the activity log and dates stay right.

### What the candidate sees before filling

The popup reads the chosen resume as soon as it is chosen and shows the values the form will
receive, each labelled, with "Not in this resume" for a gap and a link to the resume's editor. The
same read feeds the fill, so what is shown is what is typed. Questions are recognised by their
phrasing ("do you…", "have you…", "are you…" except "are you based/located") and skipped before
any pattern runs, so "Do you have a bachelor's degree?" is never answered with a degree.

### Cover letters

A letter upload is a file input described as a cover letter; a letter box is a textarea or text
input described the same way. The upload wins when both exist; a letter already there stays.

### Not in the extension: keyword scores and contacts

Competitors show a keyword overlap score in the extension. A word count computed in the popup
would disagree with the match score the product computes when tailoring, and two scores for one
resume mislead. The extension shows the product's own score and offers tailoring instead. Saving
LinkedIn contacts needs a contacts model in the tracker; that is its own change.

## Risks / Trade-offs

- **A label that lies.** Patterns can misread a field; the deny-list and never overwriting reduce
  it, and the candidate reviews the form before submitting. The report names what was filled.
- **Watermarked file on the free plan.** The attached PDF is the export the candidate would
  download, with the same watermark rule. The popup does not hide it.
- **Export rate limit.** A burst of fills hits the per-account export limit; the popup shows the
  failure and the fill still completes without the file.
- **Sites that rebuild the form on input.** Some forms re-render after a change; values set before
  a re-render may be lost. Filling again is safe because filled fields are skipped.
