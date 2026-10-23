## Why

The job tracker (#122–#124) only knows about an application once the candidate types it in, and
the moment they find a job is on someone else's site — LinkedIn, Indeed, a careers page. Copying a
role, a company, a link and the posting across by hand is exactly the friction that makes people
stop tracking after the first week. A browser extension turns "I'm looking at a job" into a tracked
application in one click, with the posting saved so the resume can be tailored to it later.

## What Changes

- **A Chrome extension (Manifest V3), `apps/extension`.** Clicking it on a job posting reads the
  page's `JobPosting` structured data (the schema job sites publish for search engines), falling
  back to the page's title, and shows an editable form: role, company, location, work mode, link,
  stage (Saved or Applied) and the posting. **Save** creates the application through the existing
  `POST /applications`; a posting already tracked is recognised by its link and offered as
  **Open in Resume Graph** instead.
- **Least privilege.** `activeTab` + `scripting`: the page is read only when the candidate clicks,
  only that tab, and nothing is sent until they press Save. No content script on every page, no
  broad host permissions — only the API's origin.
- **Signing in once.** The extension opens the web app's **Connect** page. Signed in there, the page
  asks the API for a one-time Firebase custom token and hands it to the extension over Chrome's
  site-to-extension messaging; the extension signs in with Firebase's extension SDK and keeps its
  own refreshing session. The page hands a token only to extension ids on an allowlist, and the
  extension accepts messages only from the app's origin.
- **`POST /auth/extension-token`.** Mints that custom token for the signed-in caller. Refused to
  guests, rate limited per account, and reported like any other failure.

## Capabilities

### New Capabilities

- `browser-extension`: the extension — what it reads, what it sends, how it signs in, and what it
  never does.

### Modified Capabilities

- `authentication`: ADDED _The extension signs in with a token minted for the signed-in caller_.

## Non-goals

- **No content script on job sites** (no floating "Save" button, no scraping lists of jobs). Each
  is a broader permission for a convenience; one click on the icon is enough to start.
- **No tailoring inside the extension.** Saving stores the posting; tailoring stays in the app,
  one click away from the saved application.
- **Firefox and Safari.** The build targets Chromium (Chrome, Edge, Brave).

## Impact

- **New:** `apps/extension` (`scope:extension`, depends only on `scope:core` and `scope:design`).
- **apps/api:** the token route and a `CustomTokenMinter` beside the identity resolver, its Firebase
  adapter in `adapters/firebase-auth.ts` (owned by this change), wired in the composition root; a
  new rate-limited work kind.
- **apps/web:** the `/extension/connect` page; `VITE_EXTENSION_IDS` (allowlist).
- **Infrastructure:** minting custom tokens needs `iam.serviceAccounts.signBlob` — the API's
  runtime service account must hold **Service Account Token Creator** on itself. Until it does, the
  route fails and is reported; nothing else changes.
- **No model call, no allowance.** Saving an application is free on every plan, as it is in the app.
- **PII:** the extension sends the posting (an employer's ad, not the candidate's data) and the
  fields the candidate confirmed, only on Save. It stores only its Firebase session. The
  application it creates is the same record, with the same retention and deletion, as one typed in
  the app. Its Chrome Web Store privacy disclosure says so.
