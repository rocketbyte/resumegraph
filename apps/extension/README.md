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

1. **One-time, infrastructure:** custom tokens are signed by the API's runtime service account,
   which needs `roles/iam.serviceAccountTokenCreator` **on itself**. Without it the connect page
   shows an error and the failure is reported to Sentry.
2. Build with production values (`VITE_API_BASE_URL`, `VITE_EXTENSION_APP_URL=https://app.resumegraph.io`,
   the production `VITE_FIREBASE_*`), bump `version` in `package.json`, and zip the contents of
   `dist/`.
3. Upload to the Chrome Web Store. The store assigns the extension id: set the repository variable
   `VITE_EXTENSION_IDS` to it (CI writes it into the web app's build) and redeploy the web app.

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
