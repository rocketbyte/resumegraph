# Resume Graph browser extension

Saves the job posting in the current tab to the Resume Graph tracker in one click (#141, OpenSpec
change `browser-extension`). Chrome, Edge and Brave (Manifest V3).

## How it works

1. **Read on click.** Clicking the toolbar icon grants access to that one tab (`activeTab`), and
   `src/reader.ts` runs there: it reads the page's schema.org `JobPosting` (the data job sites
   publish for search engines), else the page title. Nothing runs on pages the candidate does not
   click on.
2. **Check and save.** The popup shows an editable form. **Save** sends it to `POST /applications`,
   validated first with `NewApplicationSchema` from `@resumegraph/core` — the schema the API uses.
   A posting already tracked (same link, ignoring fragments and tracking parameters) is offered as
   **Open in Resume Graph** instead.
3. **Sign in once.** The popup opens the app's `/extension/connect?ext=<id>` page. Signed in there,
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

The build reads the root `.env`:

| Variable                          | Used for                                                    |
| --------------------------------- | ----------------------------------------------------------- |
| `VITE_API_BASE_URL`               | API calls, and the manifest's only `host_permissions` entry |
| `VITE_EXTENSION_APP_URL`          | the connect page, and `externally_connectable`              |
| `VITE_FIREBASE_*`                 | the Firebase project (same values as the web app)           |
| `VITE_FIREBASE_AUTH_EMULATOR_URL` | the Auth emulator, in development only                      |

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
