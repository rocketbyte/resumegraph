# Resume Graph browser extension

Saves the job posting in the current tab to the Resume Graph tracker in one click (#141, OpenSpec
change `browser-extension`), and fills that tab's application form with the candidate's details and
resume (#171, `extension-autofill`). Chrome, Edge and Brave (Manifest V3).

## How it works

1. **Read on click.** Clicking the toolbar icon grants access to that one tab (`activeTab`), and
   `src/reader.ts` runs there: it reads the page's schema.org `JobPosting` (the data job sites
   publish for search engines), else the page title. Nothing runs on pages the candidate does not
   click on.
2. **Check and save.** The popup shows an editable form. **Save** sends it to `POST /applications`,
   validated first with `NewApplicationSchema` from `@resumegraph/core` — the schema the API uses.
   A posting already tracked (same link, ignoring fragments and tracking parameters) is offered as
   **Open in Resume Graph** instead.
3. **Fill the application (#171).** When the tab also holds an application form, `src/filler.ts`
   first runs in **detect** mode (reads only). The popup then offers **Fill the form** with a resume
   picker: the resume linked to this application first, else the newest. Filling puts the resume's
   contact details (`src/applicant.ts`) into the fields it recognises, through the input's own value
   setter and `input`/`change` events so React and Vue forms see them, and attaches the resume PDF
   from `POST /runs/:id/export` through a `DataTransfer`. It never overwrites a value, never touches
   selects, radios or checkboxes, skips references, salary, sponsorship and demographic questions,
   and **never submits**. Not offered on LinkedIn. **I submitted it** then records the submission
   (`PUT /applications/:id/submission`), creating the application first when it was not tracked.
   Before filling, the popup shows **Your details, from Resume Graph** for the chosen resume (gaps
   named, an edit link). Education fields, and the chosen **cover letter** (PDF to a letter upload,
   else text to a letter box), are filled too. **Tailor a new resume to this job** saves the posting
   and opens `/resumes/new?application=<id>`. Saving keeps the posted `baseSalary` and an optional
   note. **Alt+Shift+R** opens the popup.
4. **Right-click a selection (`src/menu.ts`).** "Tailor my resume to this job" saves the job with
   the selection as its posting and calls `POST /runs/unattended` (one tailoring, from the career
   record, analyzed and written in one request with no interview). The icon shows … while it
   works and ✓ when the resume is in the library; the next popup opens on it, marked New. The
   service worker is kept awake only while the request is out. With no career record or no
   tailorings left it opens `/resumes/new?application=<id>`. "Save this job" only saves. The app
   announces background resumes too (`apps/web/src/shell/BackgroundResumes.tsx`).
5. **My resumes.** The popup's second tab lists the library: Download PDF (the export route) and
   Open (the run's questions when it waits for answers).
6. **Microdata.** `reader.ts` also reads `JobPosting` microdata (Get on Board), and splits
   "Role at Company - Place | Site" titles when a page publishes neither.
7. **Sign in once.** The popup opens the app's `/extension/connect?ext=<id>` page. Signed in there,
   the page asks `POST /auth/extension-token` for a Firebase custom token and hands it over with
   `chrome.runtime.sendMessage`. The service worker accepts it only from the app's origin; the popup
   exchanges it for a session with `firebase/auth/web-extension`, which persists and refreshes.

## Develop

```sh
pnpm nx build extension            # → apps/extension/dist
pnpm nx test extension
```

Load `apps/extension/dist` at `chrome://extensions` (Developer mode → **Load unpacked**). Copy the
extension id shown there into the root `.env` as `VITE_EXTENSION_IDS` and restart `nx serve web`,
so the connect page will hand that id a token.

The build reads the root `.env`, resolves it once in `vite.config.mts` (validated, with dev
defaults) and hands it to the code as `__CONFIG__` (`src/config.ts`) and to the generated manifest:

| Variable                          | Used for                                                                                                  |
| --------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`               | the API's quick function (reads, saves); a `host_permissions` entry                                       |
| `VITE_API_WORK_URL`               | the API's long function (background tailoring, PDFs); required in a store build, else `VITE_API_BASE_URL` |
| `VITE_EXTENSION_APP_URL`          | the connect page, and `externally_connectable`                                                            |
| `VITE_FIREBASE_*`                 | the Firebase project (same values as the web app)                                                         |
| `VITE_FIREBASE_AUTH_EMULATOR_URL` | the Auth emulator, in development only                                                                    |

The API runs with `CVGS_AUTH=firebase` for the connect flow (dev auth has no account to mint a
token for); `pnpm dev:guest` runs that offline, with the emulator.

## Release

**Package** (locally, from the root `.env.production`, or `--env-file <path>`):

```sh
pnpm nx run extension:package   # → apps/extension/release/resume-graph-extension-<version>.zip
```

It builds from that one file only — inherited `VITE_*` values (Nx loads the root `.env`, with the
demo project and the Auth emulator) are dropped — and refuses a package whose manifest points at a
local address or whose bundle still targets the emulator or the demo project.

**From CI:** Actions → **Browser extension release** builds the same package from the repository
variables and keeps it as the run's artifact. With **publish** ticked it uploads it to the Chrome
Web Store and submits it for review (Chrome Web Store API V2, as a service account).

**First time only** — the store API cannot create an item:

1. Create the developer account (Chrome Web Store Developer Dashboard: one-time $5, 2-step
   verification).
2. **New item** → upload the zip (from the workflow's artifact, or `extension:package`). Fill in the
   listing from `store/LISTING.md` and the graphics in `store/`.
3. Copy the item id and the publisher id from the dashboard into the repository variables
   `CWS_ITEM_ID` and `CWS_PUBLISHER_ID`, and add the service account from
   `secrets.FIREBASE_SERVICE_ACCOUNT` under the dashboard's **Account → Service accounts**.
4. Set `VITE_EXTENSION_IDS` to the item id and redeploy the web app. Never add an unpacked
   development id there: it is derived from a folder path, so anyone could reproduce it.
5. Submit for review.

**Every release after:** bump `version` in `package.json`, merge, and run the workflow with
**publish**.

**Infrastructure (done):** the API's runtime service account holds Service Account Token Creator
on itself, which signing custom tokens needs.

### Permission justifications (for the store listing)

| Permission                     | Why                                                                          |
| ------------------------------ | ---------------------------------------------------------------------------- |
| `activeTab`                    | Read the job posting on the tab the user clicked the extension on, only then |
| `scripting`                    | Run the posting reader in that tab                                           |
| `storage`                      | Hold the one-time sign-in token between the connect page and the popup       |
| Host: the Resume Graph API     | Save the application and check whether the posting is already tracked        |
| `externally_connectable` (app) | Let resumegraph.io, and only it, hand the extension its sign-in token        |

### Privacy disclosure

- **Single purpose:** save job postings to the user's Resume Graph job tracker.
- **Data handled:** the job posting on the clicked tab (title, company, location, description,
  link) and the fields the user confirms. Sent to Resume Graph only when the user presses Save.
- **Not collected:** browsing history, other tabs, page contents the user did not save. No
  analytics, no remote code, no data sold or shared.
- **Stored on the device:** the Firebase sign-in session only. **Sign out** in the popup removes it.
