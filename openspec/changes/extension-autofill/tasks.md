# extension-autofill — Tasks

## 1. Extension (apps/extension)

- [x] 1.1 `src/filler.ts`: `autofill({ mode, values, file })`, self-contained (serialised by
      `executeScript`). Detect counts fillable fields and a resume upload without changing the
      page; fill sets values through the prototype setter with `input`/`change`/`blur`, skips
      filled fields, selects, radios, checkboxes and deny-listed descriptions, attaches the PDF
      through `DataTransfer`, and reports filled kinds, attachment and required fields left empty.
- [x] 1.2 `src/applicant.ts`: the values a form receives, from a resume object (name split, links
      by host, first experience as current role).
- [x] 1.3 `src/api.ts`: `resumes()` (finished, unarchived), `resume(id)`, `resumePdf(id)`,
      `recordSubmission(applicationId, runId)`; the same signed-out handling as the other calls.
- [x] 1.4 Popup: detect on open (never on `linkedin.com`); the apply panel with the resume picker
      (linked resume first, else newest), Fill the form, the report, and I submitted it — mark as
      Applied (creating the application first when untracked). No resume yet → Tailor a resume.
- [x] 1.5 Messages in English and Spanish; store description mentions filling; version 0.2.0.
- [x] 1.7 Details panel before filling (from the chosen resume, gaps named, edit link); match
      score in the resume picker.
- [x] 1.8 Education fields; cover letter picker (linked, else from the resume) attached as PDF or
      typed into a letter box; recorded with the submission.
- [x] 1.9 Tailor a new resume to this job (save, then `/resumes/new?application=<id>`).
- [x] 1.10 `baseSalary` saved as posted compensation; optional note on save.
- [x] 1.11 `_execute_action` command, Alt+Shift+R.
- [x] 1.12 Right-click on a selection (`contextMenus`): Tailor (save, `POST /runs` with the
      application, open `/resumes/:id/interview`; else `/resumes/new?application=`) and Save;
      badge marks. `menu.ts` + one spec.
- [x] 1.13 My resumes tab: library list, Download PDF, Open (interview when awaiting answers).
- [x] 1.14 Reader: schema.org microdata `JobPosting`; "Role at Company - Place | Site" titles.
- [x] 1.15 `POST /runs/unattended` (core schema, route, writer split into prepare/produce,
      `unattended` + `job_label` on the record, summary and stores; in-flight guard). One API spec.
- [x] 1.16 Extension: right-click Tailor uses it; icon … / ✓ / !, global; keep-awake while out;
      popup opens on the new resume (New) and refreshes while one is being written.
- [x] 1.17 Web: `BackgroundResumes` notice in the shell (writing → ready / failed, Open), one spec;
      `documentTitle` falls back to `job_label`.
- [x] 1.6 Tests: one filler spec (a Greenhouse-like form: contact fields filled, screening and
      prefilled fields untouched, a framework's input event fired) and one popup spec (fill with
      the linked resume, then record the submission).

## 2. Verify

- [x] 2.1 Fill a real Greenhouse-like page in Chromium: values persist through React-style
      handlers, the PDF lands in the upload.
- [x] 2.3 Load the built extension in Chromium: connect from the app, My resumes lists a resume,
      Download PDF saves it. Read a saved Get on Board posting (microdata) in Chrome.
- [ ] 2.4 Dev: right-click Tailor with a career record end to end (spends one tailoring — needs
      approval).
- [ ] 2.2 Load the packaged extension unpacked and fill a live Greenhouse and Lever posting before
      publishing 0.2.0.

## 9. Reliability (0.2.2)

- [x] 9.1 Background tailoring and PDFs go to the API's long-request function (`VITE_API_WORK_URL`);
      the quick one cut a resume off at 60 seconds. A store build refuses to package without it.
- [x] 9.2 No global resume, or no tailorings left: nothing is spent; the popup opens on a notice
      with "Continue in Resume Graph", which opens the app's tailoring on the saved job.
- [x] 9.3 The app announces a background resume that stopped without saying so, like a failure.
- [x] 9.4 Every request has a timeout; a "working" mark left by a stopped worker is cleared; the
      popup starts in parallel and never stays on "loading"; one validated build config; an
      explicit extension CSP.
- [x] 9.5 "Your details" lists every detail on its own row, exactly as a form field takes it
      (first/last/full name, email, phone, location, city, state, country, LinkedIn, GitHub,
      portfolio, title, company, school, degree, field, graduation year); one click copies it.
      Contact shows first, the rest one click away. The filler fills city, state and country
      fields from the same split.
