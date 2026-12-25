## Context

The tracker's API already takes a full application (`NewApplicationSchema`: title, company,
location, work mode, posting URL and text, source, stage). The web app signs in with Firebase Auth;
the API verifies Firebase ID tokens. Nothing in the product runs inside another site today.

## Decisions

### 1. Manifest V3, read on click

`action` popup + `activeTab` + `scripting`: clicking the icon grants access to that one tab, and
`chrome.scripting.executeScript` runs a self-contained reader there. A declared content script
would run on every page the candidate visits for the one in a hundred that is a job — a permission
warning that costs installs and a review that costs weeks. The reader has no imports because it is
serialised into the page.

### 2. Structured data first

Job sites publish schema.org `JobPosting` (as JSON-LD) so search engines can list them. It carries
the title, the hiring organisation, the location, `jobLocationType`, `employmentType` and the full
description — clean, without scraping layouts that change weekly. The reader walks every JSON-LD
block (`@graph`, arrays, nested types), takes the first `JobPosting`, turns its description's HTML
into text, and maps its enums onto the tracker's. Without one, the form starts from the page's
title and the candidate's selection, and every field stays editable.

### 3. Sign-in: a custom token, then Firebase's extension SDK

Firebase documents `firebase/auth/web-extension` with `signInWithCustomToken` for extensions: the
extension then holds its own refreshing session, so it keeps working after the hour an ID token
lasts. The custom token comes from the web app, where the candidate is already signed in:

1. The popup opens `/extension/connect?ext=<extension id>`.
2. The page checks the id against `VITE_EXTENSION_IDS` — an unlisted extension could otherwise open
   the page with its own id and receive the token — calls `POST /auth/extension-token`, and sends
   the token with `chrome.runtime.sendMessage(id, …)`.
3. The extension's service worker accepts only messages whose sender origin is the app's (also
   enforced by `externally_connectable`) and stores the token in `chrome.storage.session`; the next
   popup signs in with it and drops it.

Rejected: passing ID tokens (expire in an hour, so the candidate reconnects daily) and an
OAuth flow through `chrome.identity` (a second sign-in for people who already have one).

### 4. One schema

The form validates with `NewApplicationSchema` from `libs/core` before it is sent — the same schema
the API validates against — so a field the API would refuse is caught in the popup with the field
named.

### 5. Duplicates by link

`GET /applications` carries each summary's `posting_url`. The popup compares the current URL
(without its fragment and tracking parameters) with them and offers to open the match.

## Risks / Trade-offs

- **Sites without structured data** start from the title alone; the candidate fills the rest. The
  form is short on purpose.
- **IAM.** Custom tokens need Token Creator on the runtime service account; until it is granted the
  connect page shows an error and the failure is reported.
- **Store review** takes days; the permissions above are the ones a reviewer accepts quickly.
