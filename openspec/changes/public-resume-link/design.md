## Context

A saved resume is a run (`runs/{run_id}`): `result.resume_object` is what the writer produced and
`presentation` (template, style, `edits`) is how the owner designed it. The web app renders the two
with `TemplateDocument` from `@resumekit/react`; `applyPresentation()` in `@resumekit/schema`
(re-exported by `libs/core`) resolves the edits. Everything the app reads goes through the API with
an owner resolved from a Firebase ID token; Firestore rules deny every client and say "No document
is world-readable", and this change keeps that true: the public page reads through the API too.

The app is a Vite SPA on Firebase Hosting with a `**` → `/index.html` rewrite and an app-wide
`X-Robots-Tag: noindex, nofollow` header. Its entry chunk is ~950 KB before compression, mostly
Firebase, the shell and the router: too much to send a recruiter for one page.

The guest limit (`apps/api/src/metering/guest-limit.ts`) already solves "rate limit a stranger":
`clientAddress()` reads the last `X-Forwarded-For` hop, `addressKey()` HMACs it, and the limiter
fails closed when the key is unset.

## Goals / Non-Goals

**Goals:**

- A shared copy that holds nothing the owner did not choose to publish, with hidden contact details
  absent from storage rather than hidden at render time.
- Revocation and deletion that leave nothing behind, through the existing erasers.
- A count a candidate can trust without storing anything about viewers.
- A public page small enough that bandwidth, the dominant cost, stays negligible.

**Non-Goals:** see the proposal. Vanity URLs, indexing, analytics, expiry, letters, live links.

## Decisions

### 1. A frozen copy in its own collection, not a flag on the run

`shared_resumes/{link_id}` holds `{ link_id, owner_id, run_id, resume, presentation?, visibility, created_at, updated_at, source_updated_at, view_count, last_viewed_at? }`.

- **Why not a `shared: true` flag on the run read live:** a live read publishes every half-finished
  edit, and the public route would have to load the run's full record (resume text, answers) to
  serve a subset of it. A copy is shaped for exactly what is public.
- `source_updated_at` is the run's `updated_at` when the copy was taken; the share card compares it
  with the run's current `updated_at` to say "Your resume changed since you shared it".
- **Publish changes** overwrites `resume`, `presentation`, `visibility`, `updated_at` and
  `source_updated_at` in place: same `link_id`, same `view_count`.
- Found by run with `where owner_id == uid and run_id == id` (one composite index). One link per
  run: a `PUT` on a run that already has one updates it.

### 2. The link id is random, 128 bits, base64url (22 characters)

From `node:crypto` behind the existing `IdGenerator` port (or a new method on it). Unguessable,
so the URL space cannot be walked. The run id never appears in the public URL or response.

### 3. The copy is the finished resume, built before the write, in `libs/core`

`publicCopy(result, presentation, visibility)` is a pure function. It builds the resume the owner
sees with `shownResume()` (every edit applied, unfinished entries left out), removes `email`,
`phone`, `location` and `links` the owner did not tick, and keeps the presentation's design with
**no edits**. Unit tested because it is the privacy rule.

- **Why not the draft plus the edits:** that is what the editor needs, but published it hands any
  reader of the response what the owner removed: a hidden role, a dropped entry, and the original
  wording of every bullet they rewrote. The first implementation did exactly that; the finished
  resume carries none of it.
- **Why at write time, not at read time:** a read-time filter is one forgotten branch away from a
  leak, and the stored copy would still hold the withheld data. Changing a checkbox takes effect
  when the owner publishes, which is what an owner expects anyway.
- Defaults (`DEFAULT_SHARE_VISIBILITY`): email, phone, location off; links on, since they are the
  reason to share a page instead of a PDF.
- **Known limit:** a field format (bold, italic) keyed by an entry's position may land on its
  neighbour when an earlier entry was hidden, since the copy's entries are renumbered. Cosmetic;
  fixing it belongs with the template package's path mapping.

### 4. Public routes are their own router, exempt from App Check, limited per address

`publicRoutes(deps)` mounts:

- `GET /public/resumes/:link_id` → `{ resume, presentation? }`. No owner id, run
  id, name, timestamps or count in the response. Unknown or revoked → `404 { error: "not_found" }`.
- `POST /public/resumes/:link_id/views` → `204`. Increments `view_count` with
  `FieldValue.increment(1)` and sets `last_viewed_at`; unknown link → `404`.

Both take no identity. `/public/` joins App Check's `EXEMPT` as a prefix: a recruiter's browser has
no attestation. Both go through a new `makePublicLimit` built like the guest limit (same
`clientAddress` and `addressKey`, same `CVGS_GUEST_ADDRESS_KEY`), **failing closed**: a stranger
has nothing at stake. Defaults: 120 reads and 30 counted views per address per hour, env
overridable (`CVGS_LIMIT_PUBLIC_READ_PER_IP_PER_HOUR`, `CVGS_LIMIT_PUBLIC_VIEW_PER_IP_PER_HOUR`).
Responses carry `Cache-Control: no-store` so a revoked link stops at once and no CDN keeps a copy.

### 5. The count is deduplicated by the viewer's browser, not by the server

The share page posts a view at most once per link per day per browser (a `localStorage` date under
`rg.share.seen.{link_id}`), and never when the browser is the owner's (the web app sets
`rg.share.own.{link_id}` when the owner opens their own link from the share card; same origin).

- **Why not server-side unique visitors:** it needs a per-visitor record (an IP or fingerprint
  hash per link per day), which is a store of data about people who never signed up, plus a write
  per view to dedupe. The browser can answer "have I counted this today?" for free.
- **Honest about its limits:** a viewer in a private window or on two devices counts twice; a
  crawler that does not run scripts never counts. The card says "views", not "people".
- The per-address limit bounds inflation by one network.
- Firestore sustains about one write per second per document. A resume getting more counted views
  than that is not a realistic load; if it happens, writes past the limit fail, are reported, and
  the page still renders (the count is not on the page's critical path).

### 6. A second Vite entry for the public page

`apps/web/share.html` + `src/share/main.tsx` added to `build.rollupOptions.input`. It imports React,
`TemplateDocument`, `document.css`, `fonts.css` and the i18n messages: no Firebase, router, shell,
Sentry browser SDK or editor. Hosting gets `{ "source": "/r/**", "destination": "/share.html" }`
**before** the `**` catch-all. The page:

- reads `link_id` from the path, fetches the public view, and renders the paper at the preview's
  size (8.5in, white in both themes) on the product's own ground (`bg-ground`);
- carries the brand in a sticky top bar: "Made with [mark] Resume Graph" on the left and a
  **Create your resume, free** call to action on the right, both to the marketing site with
  `?ref=share` (counted by the marketing site's analytics, not by us); hidden when printed;
- opens the resume's own links in a new tab with `rel="ugc nofollow noopener noreferrer"`: owner-typed
  links on our domain vouch for nothing and leak no referrer;
- has a footer note (private link, hidden from search engines) and **Report this page**, a mail to
  the terms' contact naming the link id;
- sets `<meta name="robots" content="noindex, nofollow, noarchive">` in `share.html` (the header
  already covers it; the tag covers a proxy that strips headers), and the public API answers carry
  `X-Robots-Tag` too; `<title>` is the resume's name;
- shows a plain "This link is no longer available" page on `404`, and a retry on any other failure.

Shared chunks (`TemplateDocument`, React) are hashed and cached by Hosting's CDN, so a repeat
viewer downloads almost nothing.

### 7. Owner endpoints on the run

- `GET /runs/:id/share` → `{ link_id, visibility, view_count, last_viewed_at?,
outdated }` or `404` when not shared.
- `PUT /runs/:id/share` with `{ visibility: { email, phone, location, links } }` → takes or re-takes the copy; `409` when
  the run has no finished resume.
- `DELETE /runs/:id/share` → deletes the copy; `204` whether or not one existed.
- `GET /shares` → `[{ run_id, link_id, view_count, last_viewed_at? }]` for the library's cards, one
  query by owner, no resume content.

`DELETE /runs/:id` deletes the copy with the run's other derived data. The account eraser table
gains `shared_resumes` (by `owner_id`). The personal data export includes each copy.

### 8. Web: a share card on the saved resume

**Share** beside Export on `SavedResume` opens a popover card anchored to it:

- **Not shared:** "Show on the public page" with checkboxes Email, Phone, Location, Links (the
  defaults ticked and a one-line recommendation), and **Share**, which creates the link. The line
  "Anyone with the link can see this resume" is the consent.
- **Shared:** the link with a copy button, **View public page** (opens a new tab and marks the
  owner's browser), "N views · last viewed …", **Stop sharing**, and the checkboxes as published.
  **Publish changes** appears only when the resume is newer than the copy or a checkbox differs.

The open state lives in the URL (`?share`), like the posting's `?job`, so the document card menu's
**Share** item is a link to `/resumes/{id}?share` rather than a second copy of the card. Document
cards show a small "Shared · N views" line when a share exists.

## Risks / Trade-offs

- [A shared resume is copied or scraped by someone who has the link] → The owner controls who gets
  it; contact details are off by default and withheld fields never stored; revocation is immediate; noindex keeps it out of search.
  A copy someone already saved cannot be recalled, and the consent sentence says so plainly.
- [Abuse of a public, unauthenticated endpoint drives cost] → per-address limits failing closed,
  `no-store`, the function's existing instance cap, and responses that are a single document read.
- [Counts are inflated by private windows or deflated by blocked storage] → stated as "views"; no
  claim of unique people. Storage blocked → the page counts at most once per load, still bounded.
- [The copy drifts from the resume] → by design; the outdated notice and **Publish changes** make the
  drift visible and one click to fix.
- [Template or schema changes break old copies] → copies are parsed with the same
  `ResumeObjectSchema`/`ResumePresentationSchema` as runs; a copy that no longer parses answers
  `404` and is reported, and the owner re-shares.
- [A second build entry adds build complexity] → one input, one rewrite, covered by one route test
  and the build itself.

## Migration Plan

Additive. Deploy the API (new collection, routes, index) before the web build that links to it;
the hosting rewrite ships with the web build. Rollback: remove the rewrite and the share action;
existing copies are erased by deleting the collection, or left to account deletion.

## Open Questions

- None blocking. Marketing may later want a "Share" mention on the pricing page; not part of this
  change.
