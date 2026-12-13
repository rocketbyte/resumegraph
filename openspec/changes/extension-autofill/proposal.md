## Why

The extension (#141) turns "I'm looking at a job" into a tracked application in one click. The
next minutes are the slow ones: the employer's application form asks again for the name, email,
phone, location and links the candidate has already given Resume Graph, and for the resume file
they tailored for this very job. Typing those into every form is the chore that makes candidates
apply to fewer jobs, and it is where competitors (Simplify, Teal) keep people in their extension.

Autofilling the form, and attaching the tailored resume, closes the loop between tailoring and
applying — while the candidate still reads and submits every application themselves.

## What Changes

- **Fill this application.** On a page with an application form, the popup offers **Fill the
  form**. One click fills the fields it can identify with confidence — first, last and full name,
  email, phone, location, LinkedIn, GitHub, website, current title and company, and the latest
  school, degree, field of study and graduation year — attaches the chosen resume as a PDF to the
  resume upload, and adds the chosen **cover letter** (its PDF to a letter upload, else its text to
  a letter box). It reports what it filled and how many required questions are left.
- **The candidate sees where it comes from.** Before filling, the popup shows **Your details, from
  Resume Graph**: name, email, phone, location, links and education as the chosen resume holds
  them, with "Not in this resume" for a gap and **Edit these details in Resume Graph** (the
  resume's editor). Each resume in the picker shows its match score when it has one.
- **Tailor from the job.** **Tailor a new resume to this job** saves the posting (as Saved) and
  opens the app's tailoring flow on it (`/resumes/new?application=<id>`), so the posting is not
  pasted twice. When the candidate has no resume yet, this is the offer.
- **Save more of the job.** Saving now keeps the **posted salary range** from the page's
  `baseSalary` (into the application's compensation) and an optional **note**.
- **Keyboard shortcut.** Alt+Shift+R opens the popup (a user gesture, so `activeTab` applies).
- **Right-click on selected text.** Two menu items on a selection: **Tailor my resume to this job
  (uses 1 tailoring)** saves the job with the selection as its posting and, with a career record,
  writes the resume **in the background** (new `POST /runs/unattended`: analyze and write in one
  request, no interview) while the candidate keeps browsing — the icon shows … then ✓, and the
  next popup opens on the new resume marked **New**. **Save this job to my tracker** saves it. Both sit under one **Resume Graph** entry in the
  right-click menu (otherwise Chrome groups them under the store name).
  With no career record or no tailorings left, the app's tailoring flow opens on the saved job.
- **Background resumes announced in the app.** Wherever the candidate is in the app, a notice says
  a resume is being written for "Role · Company", then that it is ready (Open) or could not be
  finished (Open → retry). Runs carry `unattended` and `job_label` so this works before analysis.
- **My resumes tab.** The popup has two tabs, **This page** and **My resumes**: every resume in the
  library, newest first, with **Download PDF** (the export the app gives) and **Open** (a run
  waiting for answers opens on its questions), and **Open Resume Graph**.
- **Postings in microdata.** The reader also reads schema.org `JobPosting` published as microdata
  (`itemscope`/`itemprop`), which boards such as Get on Board use instead of JSON-LD, and splits
  "Role at Company - Place | Site" page titles into role and company when there is neither.
- **Which resume and letter.** The resume already linked to this application in the tracker is
  chosen first, otherwise the newest finished resume; the letter linked to the application, else
  the one written from that resume. The candidate can pick others. The details come from the
  chosen resume, so the form matches the file attached to it.
- **The candidate submits.** The extension never presses the site's submit button, never answers
  screening, eligibility, salary or demographic questions, and never overwrites a field that already
  holds a value. After submitting on the site, **I submitted it — mark as Applied** records the
  submission with that resume and letter through the tracker's existing submission endpoint,
  creating the application first when the posting was not yet tracked.
- **One new permission, `contextMenus`,** for the right-click items; no host permission is added
  and there is still no content script. The form is read and filled only on the tab the candidate
  activated, only when they press the button; a menu item is that activation for its tab.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `browser-extension`: ADDED _An application form is filled from the candidate's resume, and the
  candidate submits it_; ADDED _A submitted application is recorded with its resume_; MODIFIED _The
  extension reads only what it is asked to, and sends only on save_ (it now also sends on fill and
  on recording a submission, both explicit).

## Non-goals

- **No automatic submission, no bulk applying.** Pressing submit, answering screening questions and
  confirming eligibility stay with the candidate. Sending an application unseen, in their name, is
  the opposite of a product that never invents experience; it also breaks job sites' terms and the
  Chrome Web Store's single-purpose and deceptive-behaviour policies.
- **No filling on LinkedIn.** LinkedIn's terms forbid automation tools on its site, and the risk
  falls on the candidate's account. The fill control is not offered on `linkedin.com`.
- **No work history or free-text answers typed into forms.** Work history differs per site, and
  the attached resume carries it; answers to questions are the candidate's. A later change can add
  per-ATS mappings (Workday's multi-step history).
- **No LinkedIn contacts or companies saved from the extension.** The tracker has no contacts model
  yet; that belongs to its own change, with its own PII statement.
- **No keyword checker in the extension.** A word-overlap score computed in the popup would
  disagree with the product's own match score and mislead; matching stays the tailoring flow's.
- **No server change.** Everything the fill needs is already served: the resume list, a resume's
  content, its PDF, and the submission record.

## Impact

- **apps/extension:** a self-contained `filler.ts` (detect and fill, injected with
  `chrome.scripting.executeScript`), a pure `applicant.ts` (the values a form receives, from a
  resume), client calls (resume list, one resume, its PDF, cover letters, one letter's text and
  PDF, a note, record a submission), `baseSalary` in the reader, the popup's apply and details
  views, the `_execute_action` command, English and Spanish messages, the store listing. Version
  0.2.0.
- **apps/api, apps/web, libs/core:** no change. The extension uses `GET /runs`, `GET /runs/:id`,
  `POST /runs/:id/export` and `POST /cover-letters/:id/export` (owner-scoped, rate limited per
  account, watermarked on the free plan as everywhere), `GET /cover-letters[/:id]`,
  `POST /applications/:id/notes`, `PUT /applications/:id/submission`, and the app's existing
  `/resumes/new?application=<id>`.
- **Model calls only through the tailoring routes.** Filling, saving and downloading are free on
  every plan. The right-click **Tailor** item calls `POST /runs/unattended`, which reserves one
  tailoring from the allowance (the metering gate) exactly as `POST /runs` does, refunds it if the
  analysis fails, applies the rewrite limit to the writer, spends nothing without a career record,
  and answers a second click with the run already in flight instead of charging again. Its menu
  label says it uses a tailoring. The model calls are the app's own (analysis + writer), minus the
  interview; the app's notice polls only while a background run is in flight.
- **API, core and web.** `runs-api` gains the background route and two summary fields
  (`unattended`, `job_label` — the job's title and company, not candidate data; bounded, deleted
  with the run). The Firestore and memory `RunStore` adapters (owned by `runs-api`) store them.
  The writer is split so the streamed and background paths share one implementation; no new
  adapter, port or retryable process (`run.analyze`/`run.write` failures are reported and
  retryable as before). `tailoring-ux` gains the in-app notice.
- **PII:** the candidate's contact and education details, resume and letter go from the API to
  the extension when the popup opens on a form (to show them), and into the page only when the
  candidate presses Fill, on the tab they chose; they are held in memory for that popup and never
  stored by the extension. A note and the posted salary are stored on the application, deleted
  with it. What the employer's site receives is what the
  candidate then submits there. Retention and deletion of the application record are unchanged.
