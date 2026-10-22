# PDF export

The resume as a file: the **same** components, stylesheets, page geometry and
paginator that draw it on screen, printed by a real browser engine on the server.

There is one definition of every template. The PDF is not a second rendering of
the document — it is the document.

**Cover letters go the same way.** `POST /cover-letters/:id/export` renders
`LetterDocument` — the component the letter view on screen draws — through the
same bundle, renderer, gates and artifact cache. The only difference is that a
letter has no paginator to wait for: it is one flowing column, the browser
breaks it, and an `@page` rule carries the margins onto every sheet.

---

## How it works

```
apps/api                                    Cloud Run (private)
┌────────────────────────────────┐          ┌──────────────────────┐
│ POST /runs/:id/export          │          │  stock Gotenberg     │
│  1. verify Firebase ID token   │          │  (headless Chromium) │
│  2. load run BY owner          │          │                      │
│  3. require template_export    │  HTML    │  loads the document  │
│  4. cache hit? → return bytes  │ ───────▶ │  runs the bundle     │
│  5. build self-contained HTML  │          │  waits for 'ready'   │
│     = shell + bundle.css       │ ◀─────── │  prints to PDF       │
│       + bundle.js + payload    │   PDF    └──────────────────────┘
│  6. store under exports/{uid}/ │
└────────────────────────────────┘
```

**The browser tier contains none of our code.** Chromium's process lifecycle,
crash recovery, shared-memory sizing and health checking are a pinned
dependency's solved problem rather than our backlog.

### Why a browser bundle rather than server-rendered HTML

Not because the components cannot be server-rendered — they can.
`renderToStaticMarkup` of `TemplateDocument` produces the whole document, text
and all. The reason is narrower, and it is **pagination**.

`PagedSheet` decides where a page ends by _measuring_ the laid-out document:
`getBoundingClientRect` on every block, a settle loop, and a correction pass for
margins that collapsed. `pagination.ts` states the constraint plainly — reading
the layout is a browser question, and every measurement outside a browser is
zero. Server-rendered markup therefore arrives **unpaginated**: no pushed
margins, one sheet reported however long the resume is, and the page breaks left
to whatever Chromium's own `break-*` rules decide. That is exactly the
screen/paper divergence this feature exists to eliminate.

Paginating server-rendered markup would mean reimplementing the measuring half
of `PagedSheet` as a standalone script — a second implementation of the one piece
of code the guarantee rests on. So the export ships the real thing and lets the
renderer's Chromium run it: the paginator is **executed, not reimplemented**.

The cost is an inlined bundle of a few hundred KB. Against a render that is
already starting a browser, that is not the expensive part.

### The one difference between screen and paper

`sheetGap`. The editor draws 28px between sheets; paper has none, so the export
passes `0`. It reaches both the paginator's arithmetic and the sheets' positions,
so the two cannot disagree. Everything else is one definition used twice.

---

## Security

| Concern                        | How it is handled                                                                                                                                                                                           |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Authentication**             | `deps.owner` verifies the caller's Firebase ID token against Google's signing keys (`adapters/firebase-auth.ts`). No unauthenticated path, no header a client can set to become someone else.               |
| **Ownership**                  | The run is loaded _by_ owner. Another account's run is `404`, not `403` — the response discloses nothing about whether the id exists.                                                                       |
| **Entitlement**                | `template_export` is enforced **on the server**. It was previously honoured only by the editor's UI, which is a hint, not a gate.                                                                           |
| **Renderer reachability**      | `--ingress=internal --no-allow-unauthenticated`, with an IAM policy naming exactly one invoker: the API's service account. Not `allUsers`, not `allAuthenticatedUsers`.                                     |
| **Renderer privileges**        | Runs as `cvgs-render-sa` with **no roles at all**. It needs no Google API — it receives a document and returns bytes.                                                                                       |
| **Credentials in the browser** | None. The renderer is never pointed at a URL and never holds a session; the document is pushed to it.                                                                                                       |
| **SSRF**                       | The document is fully self-contained — CSS, fonts and bundle inlined. The renderer resolves no URL, so no resume can steer it at a metadata service or an internal address. Asserted by `document.spec.ts`. |
| **Script injection**           | `<` is escaped to `<` in the embedded payload, so no resume text can close the script element and become markup. Asserted with a hostile fixture.                                                           |
| **PII in diagnostics**         | Failures carry a status code and never the renderer's body, which can quote the document.                                                                                                                   |
| **Artifact exposure**          | Bytes are streamed over the authenticated request. **No signed URLs** — a signed URL is a bearer credential in a query string that lands in history, referrers and logs.                                    |
| **Artifact retention**         | Private, owner-scoped `exports/{uid}/`, 30-day TTL, `cache-control: no-store`.                                                                                                                              |

---

## Testing locally

### 1. The document bundle

The bundle ships prebuilt in `@resumekit/react`, at
`apps/api/node_modules/@resumekit/react/dist/export-bundle/{bundle.js,bundle.css}`.
The API's build copies it into `apps/api/dist/assets/export/`, so a plain
`pnpm nx build api` does this for you. To change it, change resumekit and link it
(`docs/resumekit.md`).

Sanity-check that the fonts are inlined — this must print **73**: one per
`@font-face` rule in `fonts/fonts.css`, imported once through `document.css`
(`letter/letter.css` deliberately does not import it again):

```bash
grep -o 'data:font/woff2' apps/api/node_modules/@resumekit/react/dist/export-bundle/bundle.css | wc -l
```

### 2. Run Gotenberg locally

Use **3001**, not 3000 — `nx serve api` already listens on 3000, and pointing the
renderer config at your own API produces a confusing run of 404s:

```bash
docker run -d --rm --name cvgs-gotenberg -p 3001:3000 gotenberg/gotenberg:8-chromium
curl -s localhost:3001/health   # must report chromium "up"
```

### 3. Point the API at it

In `apps/api/.env` (local, not `.env.deploy`):

```
CVGS_RENDER_URL=http://localhost:3001
CVGS_RENDER_IMAGE_DIGEST=local
CVGS_EXPORT_ASSETS=<repo>/apps/api/node_modules/@resumekit/react/dist/export-bundle
```

`CVGS_EXPORT_ASSETS` points at the installed bundle directly so you don't have to
rebuild the API artifact. With resumekit linked (`pnpm dev:link`, see
`docs/resumekit.md`), the same path resolves to your checkout: run `pnpm build` there
after a template edit and the next export picks it up.

Locally there is no metadata server, so the adapter sends no identity token and
the call proceeds unauthenticated — which is correct against a container on
localhost and impossible against the deployed service.

### 4. Run the stack and export

```bash
pnpm emulate            # terminal 1
pnpm nx serve api       # terminal 2
pnpm nx serve web       # terminal 3
```

Open a finished resume → **Download → PDF**. The file downloads.

A cover letter → **Download PDF**, in the letter's own dialog. Same check:

```bash
curl -X POST http://localhost:5001/<project>/us-central1/api/cover-letters/<ID>/export \
  -H 'x-owner-id: dev-user' -o /tmp/letter.pdf -D -
pdftotext /tmp/letter.pdf - | head   # the candidate's name and the date line
pdffonts /tmp/letter.pdf             # Gelasio, embedded — not a host font
```

### 5. Verify by hand

```bash
# The whole path, without the UI. In dev auth, x-owner-id stands in for a token.
curl -X POST http://localhost:5001/<project>/us-central1/api/runs/<RUN_ID>/export \
  -H 'x-owner-id: dev-user' -o /tmp/resume.pdf -D -

# A real text layer (not an image): this must print the candidate's name.
pdftotext /tmp/resume.pdf - | head

# Page count must equal the sheet count the editor shows.
pdfinfo /tmp/resume.pdf | grep Pages
```

Re-run the same `curl`. The second response carries `x-cvgs-render: cached` and
starts no browser.

### 6. Run the suites

```bash
pnpm nx run api:test -- --run export

# The real-browser fidelity suite. Skipped unless a Gotenberg is reachable,
# which is why it does not run in CI by default.
CVGS_RENDER_IT=http://localhost:3001 pnpm nx run api:test -- --run integration
```

That last suite is the only place the central claim is actually tested: that the
printed page count equals the sheet count the paginator computed in the page. It
also asserts, via `pdffonts`, that the document is drawn in the **supplied**
face rather than the render host's — a failure that is invisible in the PDF and
only shows up there.

---

## Deploying to production

### 1. Deploy the render service

```bash
tools/deploy-render-service.sh <project-id> us-central1
```

Same region as the API function — a renderer elsewhere adds a cross-region round
trip and egress to every export, to save nothing. The script is idempotent and
prints the two values you need next.

### 2. Configure the API

Put the printed values in `apps/api/.env.deploy`:

```
CVGS_RENDER_URL=https://cvgs-render-XXXXXXXX-uc.a.run.app
CVGS_RENDER_IMAGE_DIGEST=sha256:...
```

Then deploy the function:

```bash
pnpm nx build api && firebase deploy --project prod --only functions:api
```

The two deploy independently: deploying one leaves the other's artifact
untouched.

### 3. Verify in production

```bash
URL=https://cvgs-render-XXXXXXXX-uc.a.run.app

# (a) The renderer must NOT be publicly reachable.
curl -sS -o /dev/null -w '%{http_code}\n' "$URL/health"        # expect 403

# (b) NOTE: your own token may return 200 if you hold project Owner/Editor —
# those roles carry run.invoker project-wide. That is inherent to GCP, not a
# hole in the service policy. The control that matters is (a).

# (c) Export must reject an unauthenticated caller.
curl -sS -o /dev/null -w '%{http_code}\n' -X POST \
  https://<api-host>/runs/<RUN_ID>/export                      # expect 401

# (d) And a caller who is not the owner.
curl -sS -o /dev/null -w '%{http_code}\n' -X POST \
  -H "Authorization: Bearer <another user's token>" \
  https://<api-host>/runs/<RUN_ID>/export                      # expect 404

# (e) The happy path, timed. First is cold, second must be cached.
time curl -sS -X POST -H "Authorization: Bearer <ID token>" \
  https://<api-host>/runs/<RUN_ID>/export -o /tmp/p.pdf -D - | grep x-cvgs-render
```

Record the cold and cached timings — they are what tells you whether
`--min-instances=1` is ever worth its standing cost.

### 4. Confirm the fallback

Scale the renderer to zero capacity and export a resume that has never been
exported. The menu must report the failure and open the browser's print dialog,
not dead-end:

```bash
gcloud run services update cvgs-render --region=us-central1 --max-instances=0
# ... try an export in the UI, then put it back:
gcloud run services update cvgs-render --region=us-central1 --max-instances=5
```

---

## Cost

At 1 vCPU / 2 GiB / concurrency 1, ~2s per render:

| Exports/month | Render | Storage | Egress | Registry | **Total**   |
| ------------- | ------ | ------- | ------ | -------- | ----------- |
| 0             | $0     | $0      | $0     | ~$0.10   | **~$0.10**  |
| 1,000         | $0.12  | $0.01   | $0.03  | $0.10    | **~$0.26**  |
| 10,000        | $1.20  | $0.04   | $0.24  | $0.10    | **~$1.58**  |
| 100,000       | $11.70 | $0.40   | $2.40  | $0.10    | **~$14.60** |

Assumes every export renders (no cache credit) and that you pay from the first
second — the Cloud Run free tier is shared with the API function, so it is not
counted here.

**`--min-instances=1` would cost roughly $15–25/month**, more than everything
above combined. Don't take it until a measured p99 says you must.

---

## Operating it

**A template or font change** changes the bundle hash, which changes
`renderer_version`, which changes every cache key — old artifacts are orphaned
and expire on their TTL. Nothing to invalidate by hand.

**An engine upgrade** is a new digest in `CVGS_RENDER_IMAGE_DIGEST`, with the
same effect. Rolling back restores the previous cache intact, because the old
keys were never overwritten.

**If exports start failing**, the order to check:

1. `x-cvgs-render` on a known-good resume — if `cached`, the API is fine and the
   renderer is the problem.
2. Cloud Run logs for the service. `failOnConsoleExceptions` means a template
   that throws returns an error rather than a silently blank page, so a real
   failure says so.
3. `CVGS_RENDER_URL` set? The API logs `[export] CVGS_RENDER_URL is not set` at
   startup and answers `503 export_unavailable` rather than failing per request.
4. The bundle packaged? `[export] document bundle not found` at startup.

**Nothing hard-fails.** A cached artifact downloads with the renderer completely
offline; an uncached one degrades to `window.print()`, which is what this button
did before the renderer existed.
