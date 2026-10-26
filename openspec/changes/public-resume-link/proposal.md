## Why

A finished resume leaves the product only as a PDF attachment. Recruiters and hiring managers
increasingly ask for a link instead (in an application form's "website" field, a LinkedIn message, an
email signature), and a candidate has no way to know whether anyone opened what they sent. A
shareable link with a view count gives the candidate both, and gives them a reason to come back to
the product between tailorings. It costs no model call, and on every plan it is a growth channel:
each shared page is seen by exactly the people who hire.

## What Changes

- **Share a resume as a link.** From a saved resume, the owner turns on **Share link**. The server
  takes a **frozen copy** of the resume as it is designed right now (the written resume, its design
  and edits) and stores it under an **unguessable link id** (128 bits, base64url). The link opens a
  read-only page at `/r/{link_id}` rendered by the same template as the editor.
- **A frozen copy, updated on purpose.** Edits after sharing do not reach the link. The share card
  says when the copy is older than the resume and offers **Publish changes**, which replaces the
  copy and keeps the URL and the count.
- **The owner picks what the viewer sees.** Checkboxes for email, phone, location and links, with
  the recommended defaults ticked (links only). The copy is the **finished** resume, edits
  applied, so nothing the owner hid, removed or rewrote is published; withheld fields are removed
  **before the copy is stored**.
- **A card, not a page.** **Share** on the preview opens a small card: the checkboxes and **Share**;
  then the link with copy, **View public page** (new tab), the count and **Stop sharing**. The
  document card's menu offers **Share** too, opening the preview with the card open (`?share`).
- **Never indexed.** The page is served with `X-Robots-Tag: noindex, nofollow` and a robots meta
  tag, and has no sitemap entry. Only people who have the link find it.
- **Turning sharing off revokes the link immediately.** The copy is deleted; the URL answers "This
  link is no longer available". Deleting the resume, or the account, deletes the copy too.
- **A view counter that counts people, not reloads.** A view is counted once per browser per day,
  never for the owner's own visits, and only by a page that ran (crawlers that do not run scripts
  do not count). No IP address, cookie or visitor identifier is stored. The owner sees **N views**
  and **last viewed** on the share card and on the document card.
- **Every plan.** Free accounts included. The page carries a small **Made with Resume Graph**
  link to the marketing site.
- **A lean public page.** A second entry of the web app (`share.html`) with no Firebase, no app
  shell and no editor: React, the template and its CSS. Hosting rewrites `/r/**` to it.
- **Public endpoints, bounded.** `GET /public/resumes/:link_id` and
  `POST /public/resumes/:link_id/views` need no sign-in, are exempt from App Check (a recruiter's
  browser has no app attestation), and are rate limited **per network address** (keyed hash,
  never stored raw), failing closed like the guest limit.

## Capabilities

### New Capabilities

- `resume-sharing`: the share link: what the copy holds, what the viewer may see, the public page,
  revocation, the view counter and its privacy, and the public endpoints' limits.

### Modified Capabilities

- `data-retention`: MODIFIED _Deleting a document deletes what was rendered from it_: a run's
  shared copy goes with the run.

## Non-goals

- **Custom or vanity URLs** (`/r/jane-doe`). A guessable URL is an enumerable one; the link id is
  random on purpose.
- **Search-engine indexing**, even as an opt-in. Revisit only as its own change with its own
  privacy review.
- **Analytics beyond a count**: no referrer, location, device, or per-viewer history. The count is
  all the candidate needs and all the product keeps.
- **Password-protected or expiring links.** Turning sharing off is the revocation.
- **Sharing cover letters.** A letter is written to one company; a public link to it has no use.
- **Live links** that follow every edit. Decided against: a half-finished edit must never be public.
- **A PDF download on the public page.** The page is the resume; downloading stays the owner's.

## Impact

- **Owner of the new adapter:** this change implements `SharedResumeStore`
  (`apps/api/src/adapters/firestore-shared-resume-store.ts`), a new port in `libs/core`
  (`domain-ports`). No other change implements it.
- **`libs/core`:** `SharedResumeSchema`, the public view schema, `publicCopy()` (pure, unit
  tested: it is the privacy rule), the `SharedResumeStore` port, a new `DATA_INVENTORY` entry
  `shared_resumes` (`until_deleted`, `erase` on account deletion).
- **`apps/api`:** owner routes `PUT /runs/:id/share` (create or update the copy, set what the viewer
  sees), `DELETE /runs/:id/share`, `GET /runs/:id/share`; public routes above; the eraser for
  `shared_resumes`; `DELETE /runs/:id` deletes the copy; App Check exemption for `/public/*`; a
  per-address limit `public_view`.
- **`apps/web`:** a share card on the saved resume and a Share item in the document menu, the view count on the document card, the
  `share.html` entry and its page.
- **`firebase.json`:** `/r/**` → `/share.html`, before the SPA catch-all. The app's existing
  `noindex` header already covers it.
- **PII, retention and delete.** The shared copy is personal data the owner chose to publish:
  name, work history, education, links, and contact details and links only as chosen. Kept until sharing is
  turned off, the resume is deleted, or the account is deleted, whichever comes first. The view
  record holds two numbers and a timestamp: no viewer data. The personal data export includes the
  copy. Observability carries the link id and counts only.
- **Cost.** No LLM call. Per view: one function request, one Firestore read and one counted write
  (only for a counted view), plus the page's download. About $0.03–0.16 per thousand views at list
  prices, dominated by bandwidth, which the lean entry keeps small.
