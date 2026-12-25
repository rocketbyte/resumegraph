# application-documents

## Why

After #124 a candidate has a tracker and a library side by side that do not know about each other.
The tailored resume for Acme is in Documents; the Acme application is in Applications; the posting
was pasted into both. Nothing answers the two questions a candidate actually asks on the morning of
an interview — _which resume did I send them?_ and _what did the posting ask for?_ — and nothing
connects the work the product does to the search it serves.

The connection has to run both ways and from both ends of the journey:

- **Starting from the job.** A candidate saves an application while browsing, then wants a resume
  for it. Today they would open Tailor and paste the posting a second time.
- **Starting from the document.** Every candidate who used the product before #122 has tailored
  resumes and no applications. Each tailored run already knows the role, the company and the
  posting; asking the candidate to retype them would be the tracker's first impression.

## What Changes

- **An application holds links to documents**: resumes (runs) and cover letters, each link with
  the time it was made. A document MAY be linked to more than one application (one resume sent to
  two similar roles), and linking never copies or moves the document.
- **Tailor from an application.** The application page's Documents tab and its empty state offer
  **Tailor a resume for this job**, which opens the Tailor flow with the application's posting
  already in the job box (`/resumes/new?application=:id`). The posting is read **server-side** from
  the application when the run is created — never round-tripped through the client — and the new
  run is linked on creation. It is metered exactly like any other run.
- **Track a tailored resume.** A library card's menu, the saved-resume page, and the end of the
  Review step offer **Track this application**: one press creates an application from the run's
  posting (title, company, seniority, posting text — copied server-side), links the run, and opens
  it. If an application already links the run, the action is **Open application** instead.
- **Bring in what is already there.** The Applications empty state and a one-time banner offer
  **Track resumes you have tailored**: a dialog lists tailored runs not yet linked, pre-selected,
  with one stage choice for all (default Applied), and creates them in one request (≤ 50).
- **Mark as applied, with what was sent.** The application page offers **Mark as applied**: the
  candidate picks which linked resume and, optionally, which letter they sent, the date, and the
  **salary they asked for** — the figure that differs on every application, captured at the moment
  it was stated (saved as the application's ask). The
  application moves to Applied and records a **submission** — the two document ids, the template and
  language the resume had, and the time. Nothing is rendered or stored: the record points at the
  generated documents in the library. Moving a card to Applied on the board offers, without
  blocking the move, to record what was sent; an application already past Applied can record it
  from the Documents tab.
- **Letters follow their resume.** A cover letter generated from a run that is linked to
  applications is linked to the same applications. A letter written from a pasted posting can be
  linked by hand.
- **Documents show where they went.** A library card and a cover-letter card linked to an
  application show a chip — the company and the stage — that opens the application.
- **The Documents tab** on the application page lists linked resumes and letters (thumbnail, name,
  match score where known, linked date), with Open, Unlink, and **Link a document** (a picker over
  the library).
- **The Posting tab shows the analysed posting** when the application's posting came from a
  tailored run: the keyword marks and requirement outcomes of #71, for the linked run.
- **Deleting a document unlinks it** from every application; deleting an application never deletes
  a document.
- Activity entries: `document_linked`, `document_unlinked`, `submitted`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `job-applications`: links to resumes and letters; create-from-run; bulk import from runs; the
  link index the library reads.
- `application-tracker`: the Documents tab, Tailor-from-application, the import dialog, the analysed
  posting.
- `runs-api`: `POST /runs` accepts an application whose posting it uses and to which it links the
  run; deleting a run unlinks it.
- `resume-library`: the application chip and "Track this application" / "Open application".
- `cover-letter`: letters inherit their run's links; the letter card chip; deleting unlinks.
- `tailoring-ux`: the intake prefilled from an application; "Track this application" on Review.

## Impact

- `libs/core`: `ApplicationDocumentLink`, `DocumentLinkIndexEntry`, `Submission`, request schemas; the store port
  gains `linkDocument`, `unlinkDocument`, `unlinkDocumentEverywhere`, `findByDocument`,
  `listDocumentLinks`.
- `apps/api`: `routes/applications.ts` (link/unlink, `from_run_id`, `POST /applications/import`,
  `GET /applications/document-links`), `routes/runs.ts` (`application_id` on create, unlink on
  delete), `routes/cover-letters.ts` (inherit links, unlink on delete). The Firestore application
  adapter (#122's) gains the link methods; no new adapter.
- `apps/web`: Documents tab, link picker, import dialog, chips on `DocumentCard`/`DocumentRow` and
  the cover-letter cards, the intake's application mode, the Review step action.
- **PII.** Creating from a run copies the run's posting text into the application on the server; it
  is third-party text the candidate already pasted, under the same retention (until deleted). No
  resume text, answer or letter body is copied into an application. The link index is ids,
  company, title and stage — summary-only, like every listing.
- **LLM spend.** Linking, importing and creating from a run are free. Tailoring from an application
  is a normal run: it is metered in the same transaction that creates it, as every run is; this
  change adds no new billable path.

## Non-goals

- A resume or letter generated automatically when an application is created.
- Moving the application's stage when a document is linked. Linking is preparation; applying is
  "Mark as applied".
- Uploading files to an application, or storing any document. Documents here are only the
  generated resumes and letters already in the library, referenced by id.
- Freezing a copy of what was sent. The submission records _which_ resume and letter were sent and
  when; the documents themselves stay live, and the tab says when one was edited after it was sent.
- Matching existing applications to runs by fuzzy company/title comparison. Import works from the
  runs, which carry their posting; it never guesses that two records are the same job.
