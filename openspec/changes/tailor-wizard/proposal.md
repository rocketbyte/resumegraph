## Why

Tailoring is the product's core promise and its landing page's main call to action ("Match my
resume"), yet it is presented as a staged workspace inside the app's chrome: a stepper, a panel,
and long waits shown as a spinner while the model reads, analyzes and writes. The visitor sees the
least of the product exactly when it is doing the most for them. A full-screen wizard that shows the
work as it happens — their own resume laid out, the posting's requirements matched to their
experience, the tailored resume assembling section by section as it streams — turns the wait into
the demonstration, for a visitor from the landing page as much as for a signed-in candidate.

## What Changes

- **One tailoring experience, full screen.** Tailoring becomes a wizard that slides over the whole
  screen (from the right, back to the right on exit) for both a guest arriving at `/try/tailor` from
  the landing page and a signed-in candidate at `/resumes/new` (the floating "Tailor to a job"
  button). It replaces the staged workspace and its stepper. **BREAKING** for the presentation
  only: the same routes, the same run, the same requests.
- **Steps, one decision each:** _Resume_ (the career record, an uploaded document, or one typed in —
  the sources the intake already offers) → _Job_ (paste the posting) → _Analysis_ → _Coaching_ (the
  run's questions, one at a time, each answer attributed to the experiences it applies to) →
  _Building_ → _Template_ → finish into the resume's preview page.
- **The analysis is shown, not waited on.** While the run is analyzed the wizard lays out the
  candidate's own resume from the text it already holds; when the analysis returns, the posting's
  requirements appear and settle against the experience that meets them, as met, partial or
  missing, with the match score. Everything shown is the run's own data — no simulated progress
  figures.
- **The resume is built in view.** The writer already streams its structured output; the wizard
  parses that stream as it arrives and renders the tailored resume progressively — summary, then
  each role and its bullets, then skills — before the terminal result replaces it.
- **A template is chosen before finishing.** The finished resume is shown in the selected template
  beside its audit (match score before and after, the changes made, what is still missing); picking
  a template saves it as the resume's presentation. _Open my resume_ finishes into the preview page.
  A guest there is shown the resume with download unavailable until they create an account — the
  existing guest gate.
- **Motion with restraint.** Animations use transforms and opacity only, never hold up input or
  focus, and collapse to instant changes under `prefers-reduced-motion`. The animation library
  (Motion) loads only with the wizard.

## Capabilities

### New Capabilities

- None. The wizard is the tailoring presentation, which `tailoring-ux` already owns.

### Modified Capabilities

- `tailoring-ux`: the staged workspace becomes a full-screen wizard (MODIFIED _Tailoring is a staged,
  guided workspace_, _Intake panel captures resume and job_, _Writer output is streamed to the
  review step_); ADDED requirements for the analysis shown from the run's own data, the template
  chosen before finishing, and motion that respects reduced-motion and never blocks input.
- `runs-api`: the create-run response also lists every requirement of the analyzed posting with the
  evidence the gap report gave it (MODIFIED _Create-run endpoint runs analyze and returns the
  batched form_), projected from what analysis already produced, with no resume text and no added
  model call. Today it carries only the requirements that became questions, so the wizard could not
  show what the resume already meets.

## Non-goals

- **Any change to the pipeline or the questions.** No new endpoint, no new model call, no change to
  what is analyzed, asked or written; the interview still makes no model call. The only API change
  is an additive field, projected from existing data, on an existing response.
- **New guest permissions or limits.** A guest makes one tailored resume and cannot download, as
  `guest-access` already rules; the wizard only presents that.
- **Editing inside the wizard.** Edits happen in the editor the preview page leads to.
- **A marketing-site change.** The landing page already links "Match my resume" to `/try/tailor`.
- **Retiring the interview dialog used from a finished resume** (follow-up questions about gaps);
  that flow is unchanged.

## Impact

- **Cost:** none. The wizard issues exactly the requests the workspace issued (intake, create run,
  answers stream, presentation save); no model call is added and none is repeated by the
  animations. The new response field is projected from analysis already paid for.
- **PII:** no new storage, retention or delete path. The added `requirements` field carries the
  posting's requirements and evidence levels only, never the gap report's quoted resume proof, so
  resume text still never round-trips through the client. The resume text, the posting and the answers
  are the run's existing personal data under the existing retention; the progressive rendering
  holds the streamed resume only in memory, as the workspace did. No payload reaches analytics or
  error reports.
- **apps/web:** a new `features/tailor-wizard/` (wizard frame, steps, analysis and build scenes, a
  progressive resume renderer) driven by the existing `useRun` hook; `/resumes/new` and the guest's
  `/try/tailor` mount the wizard outside the shell; `TailorWorkspace`, its stepper usage and the
  intake panel's in-shell layout are removed once the wizard covers their scenarios; the floating
  "Tailor to a job" button is unchanged and leads to it.
- **Dependencies:** `motion` (animation; lazy-loaded with the wizard) and `partial-json` (parsing
  the writer's partial structured output), both added to `apps/web` only.
- **libs/core:** a `RequirementView` schema and an optional `requirements` on the create-run
  response, with a pure projection from `JobSpec` + `GapReport` beside `summarizeJob`.
- **apps/api:** `POST /runs` includes the projection. **libs/agents:** no change. **Adapter
  ownership:** none touched.
