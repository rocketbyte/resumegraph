# cv-graph-stack — Feature Roadmap

The product is defined in `openspec/config.yaml` (context). This file is the **ordered
index** of changes (units of work) and the capabilities (durable specs) each one introduces.

## Ordering rules (see CLAUDE.md)

- The **#** column is the global implementation `order` and MUST equal the `order:` field in
  each change's `.openspec.yaml`. Numbers are contiguous and unique.
- **Implement in ascending order.** A change is not started before every lower-order change
  it depends on is applied.
- One capability has **exactly one owning change** (introduced via `## ADDED`); later changes
  alter it via `## MODIFIED`. Inserting a change means renumbering here and in the yamls together.
- Hard gate: **no billable LLM endpoint is publicly reachable before `usage-metering-billing`
  (#8).**

Legend: ✅ authored (proposal→design→specs→tasks, `--strict` valid) · 🔨 authored, implementation
under way · ✍️ proposal drafted · ⬜ planned

## Phase 0 — Foundation

| #   | Change                  | Capabilities                       | Status |
| --- | ----------------------- | ---------------------------------- | ------ |
| 1   | `bootstrap-monorepo`    | `monorepo-workspace`               | ✅     |
| 2   | `domain-core`           | `domain-model`, `domain-ports`     | ✅     |
| 3   | `resume-knowledge-base` | `resume-knowledge-base`            | ✅     |
| 4   | `firebase-platform`     | `firebase-project`, `emulator-dev` | ✅     |

- `resume-knowledge-base`: the documented, versioned 2026 recruiter/ATS rulebook in
  `libs/core` (framework-free) across seven dimensions — content, format/ATS, dates·tense·voice,
  length·language, skills·keywords, impact, attractiveness. It is the product's "AI HR
  assistant" knowledge; the injected `GUIDE` digest is rendered from it (single source, MODIFIES
  `domain-model`'s GUIDE requirement). Depends only on `domain-core`.
- `firebase-platform`: Firebase project config, Firestore rules/indexes, Cloud Storage
  buckets, Auth enablement, the Cloud Functions v2 deploy target for `apps/api`, Firebase
  Admin SDK initialization, and the local emulator suite. Validates monorepo-lib bundling into
  a single function artifact.

## Phase 1 — The engine

| #   | Change           | Capabilities         | Status |
| --- | ---------------- | -------------------- | ------ |
| 5   | `agent-pipeline` | `tailoring-pipeline` | ✅     |
| 6   | `runs-api`       | `runs-api`           | ✅     |

The `job_analyst → gap_analyst → writer` LangGraph.js graph and the two-endpoint batched
flow. `agent-pipeline` injects the `GUIDE` digest from `resume-knowledge-base` (#3). End of
this phase: a resume + posting produces a streamed, honestly-grounded tailored resume object —
behind auth + metering, not yet publicly launched.

## Phase 2 — Accounts & money (launch gate)

| #   | Change                   | Capabilities                      | Status |
| --- | ------------------------ | --------------------------------- | ------ |
| 7   | `auth-accounts`          | `authentication`, `user-profile`  | ✅     |
| 8   | `usage-metering-billing` | `usage-metering`, `billing-plans` | ✅     |

- `auth-accounts`: Firebase Auth on web + API, owner-scoped access, session verification.
- `usage-metering-billing`: per-plan run caps enforced in the **same transaction** that
  creates a run, plus the plan catalog. **This is the launch gate.** As authored it also carried a
  Stripe metered-billing port; `payments-checkout` (#25) **removes** it — metered usage-reporting is
  the wrong model for prepaid allowances, and it never executed in any environment.

## Phase 3 — Product surface

| #   | Change                  | Capabilities                      | Status |
| --- | ----------------------- | --------------------------------- | ------ |
| 9   | `resume-ingestion`      | `resume-intake`, `job-intake`     | ✅     |
| 10  | `web-tailoring-flow`    | `tailoring-ux`                    | ✅     |
| 11  | `llm-cost-optimization` | (modifies `domain-model`,         | ✅     |
|     |                         | `tailoring-pipeline`, `runs-api`) |        |
| 12  | `deploy-readiness`      | (modifies `firebase-project`)     | ✅     |
| 13  | `web-auth-signin`       | (modifies `tailoring-ux`)         | ✅     |

- `resume-ingestion`: upload/paste resume (PDF via Claude native document input), store the
  original in Cloud Storage, capture the job description. Inside the PII boundary.
- `web-tailoring-flow`: the Vite/React SPA MVP screen — **left panel** uploads the CV + a job-
  details box; on _Continue_, the **right panel** conducts the interview **one question at a
  time**, each answered in the candidate's own words; then it generates and shows the fully
  formatted resume (bullets/dates/sections per the knowledge base). Backend stays batched
  (`POST /runs` returns all `questions[]`; the UI paginates them one at a time and submits the
  answers together to `POST /runs/:id/answers`) — no `interrupt()`/checkpointer. This is the one
  place the interview UX and live resume preview are realized.
- `llm-cost-optimization`: the first change authored **from measurement rather than estimate**.
  A real run cost ~7× the priced estimate because two Zod invariants (the `Match` question
  refinement, the kebab-case `id` pattern) never reach the model — `z.toJSONSchema` drops one
  and the provider does not enforce the other — so the repair loop re-ran whole nodes at full
  price. Moves those constraints into field descriptions, makes `contact.email` optional (a
  required field with no honest source is a fabrication trap), strips duplicated context from
  the writer prompt, and enables prompt caching. Owns no capability; modifies three.
- `web-auth-signin`: the deployed SPA had no way to sign in — `signIn()` existed but no button
  called it, so every production request 401'd with the user stuck on "Please sign in." Invisible
  in dev (header bypass) and tests (fake client); only a real deploy surfaced it. Adds the
  sign-in/out control and live auth-state tracking. Modifies `tailoring-ux`.
- `deploy-readiness`: closes the gap between "a deploy target exists" and "a deploy works".
  The predeploy hook built the compile output rather than the packaged artifact, and neither
  secrets nor non-secret config had a path into the Functions runtime that survives a build.
  Also the change under which the Firestore and Cloud Storage adapters ran for the first time
  (against the emulator) — every test before it used in-memory fakes.

## Phase 3.5 — Redesign, onboarding & cover letters

The product's visual + UX overhaul: a light-first, dark-capable design system, a conversion-
oriented sign-in/onboarding experience, an intuitive authenticated app shell, the tailoring flow
reshaped into a guided workspace with a saved-resume library, and cover letters as a new product
line. Ordered first-to-last by dependency: tokens → auth surface → shell → workspace → letters.
Depends only on applied work (#7 auth, #8 metering, #9 intake, #10 flow, #13 sign-in); does **not**
depend on retention (#28) or templates (#29-38).

| #   | Change                    | Capabilities                                           | Status |
| --- | ------------------------- | ------------------------------------------------------ | ------ |
| 14  | `web-design-system`       | `design-system`                                        | ✅     |
| 15  | `web-auth-experience`     | `auth-experience` (modifies `authentication`)          | ✅     |
| 16  | `web-app-shell`           | `app-shell`, `user-preferences`                        | ✅     |
| 17  | `web-resume-workspace`    | `resume-library` (modifies `tailoring-ux`, `runs-api`) | ✅     |
| 18  | `cover-letter-generation` | `cover-letter`                                         | ✅     |
| 19  | `web-stitch-redesign`     | (modifies `design-system`, `app-shell`,                | ✅     |
|     |                           | `tailoring-ux`, `runs-api`)                            |        |

- `web-design-system`: the visual foundation — a light-default, dark-capable CSS custom-property
  **token layer** (color/type/space/radius/elevation/motion), a persisted theme controller
  (choice > OS > light, no-FOUC boot), and a set of accessible, token-styled **primitives**
  (Button, Input, Field, Card, Badge, Alert/Toast, Spinner, Dropzone, Avatar, Tabs, Dialog,
  ThemeToggle). Brandable by editing token values in one place. Re-skins the existing flow onto
  the primitives with no behavior change. Consumed by every later redesign surface.
- `web-auth-experience`: the signed-out **front door** — a split-screen page that _sells_ the
  product (value points, before→after demo, ATS-ready badge) beside the auth form: Google +
  email/password sign-in, account creation, and a password-reset flow. Modifies `authentication`
  to add password/create/reset methods to the UI-free web auth helper; the server token verifier
  is unchanged (method-agnostic). No pre-auth LLM call.
- `web-app-shell`: the authenticated **home** — persistent sidebar (Dashboard, Resumes, Cover
  letters, Preferences), top bar with theme toggle + account menu, responsive drawer, client
  routing, and the auth gate (signed-out → #15, signed-in → shell). Adds the Dashboard landing and
  the `user-preferences` screen (account, plan/quota from `GET /usage` + `GET /me`, appearance,
  sign-out, a signposted delete-account entry that routes to #28). Reads existing endpoints only.
- `web-resume-workspace`: the tailoring flow reshaped into a **guided, staged workspace** (Upload →
  Interview → Review) with a dropzone upload and an ATS-ready review + copy affordance, plus a
  **Resumes library** of saved tailored resumes. Modifies `tailoring-ux` (presentation, auth chrome
  moves to the shell) and `runs-api` (adds an owner-scoped, summary-only `GET /runs` list +
  `RunStore.listByOwner`). Drives the existing metered endpoints; adds no LLM spend.
- `cover-letter-generation`: a **new billable LLM capability** — generate a cover letter for an
  existing run, grounded only in that run's resume + job + confirmed answers (never invents;
  ungrounded → `still_missing`). Introduces the `CoverLetterStore` port, a `cover_letter_writer`
  use-case (one grounded call, reused model routing + caching), a **metered** `POST
/runs/:id/cover-letter` (quota reserved in the same transaction — honors the #8 gate), and the
  Cover letters section. Ordered last: depends on the workspace (#17). Retention of the
  `cover_letters` collection is added to #28.
- `web-stitch-redesign`: the redesign wave built the right structure without a visual reference;
  this change lands the reference. Retunes the #14 token **values** to the Stitch design
  ("Modern AI Resume Builder"), extends the primitive set with the shapes it needs (chat bubble,
  icon stepper, score ring, glass panel, inline icon set), restyles the shell and dashboard, and
  reshapes the **interview into a chat transcript** in which answered questions stay visible and
  every question carries "Question N of M". Question **generation** is untouched — the transcript
  presents the same static `deriveQuestions` array. Adds an optional `job` summary to the
  create-run response, projected from the `JobSpec` analyze already produced. **Zero LLM spend
  change**: no new prompt, node, call site, or model-output field; the design's voice coach and
  live-confidence panel are deliberately not built for exactly that reason. Ordered after the
  wave it re-skins (#14–#18) and before retention (#28), which it does not touch.

## Phase 3.6 — Reusing what the candidate already made

| #   | Change                        | Capabilities              | Status |
| --- | ----------------------------- | ------------------------- | ------ |
| 20  | `tailor-from-existing-resume` | (modifies `tailoring-ux`) | ✅     |

- `tailor-from-existing-resume`: a returning candidate re-supplied the same document for every job,
  even though `GET /runs` already listed their tailored resumes and `GET /runs/:id` already
  returned one to its owner. The Upload step now offers the **three most recent finished** tailored
  resumes; selecting one starts the new tailoring from that resume's own text (serialized with the
  review step's existing `resumeToText`). The paste-text fallback is removed in the same pass — it
  produced the worst input of the three and doubled the intake surface. Owns no capability and
  changes **no server code**: no endpoint, collection, port, or schema field, and **zero LLM spend
  change**. An earlier draft built a library of the raw uploads (`resume_sources` collection +
  port + endpoint); it was implemented and then removed once it was clear the resumes worth reusing
  are the ones the candidate created — see the change's Alternatives.

## Phase 3.7 — The account surface

| #   | Change                 | Capabilities                               | Status |
| --- | ---------------------- | ------------------------------------------ | ------ |
| 21  | `web-account-settings` | (modifies `user-profile`, `billing-plans`, | ✅     |
|     |                        | `user-preferences`)                        |        |

- `web-account-settings`: Settings was four read-only panels, and the data behind them was thinner
  still — the profile had no name (the sidebar derived one from the email local-part) and the plan
  catalog knew a run cap and nothing else. This change adds optional `first_name`/`last_name` with
  an owner-scoped `PATCH /me` (server-owned fields refused, not ignored), extends the plan catalog
  with name/price/cadence/inclusions **as data**, and rebuilds the screen as **Account Settings**:
  profile card, plan card with price + inclusions + quota, and a payment area that says plainly
  that billing is not connected. Inclusions state only real capabilities — a product that refuses
  to invent experience does not advertise features it lacks. **Zero LLM spend change**; no money
  moves. The payment provider will be **PayPal** (subscriptions + one-time), deliberately left to
  its own change so nothing here is shaped around a provider.

## Phase 3.8 — The domain

| #   | Change                  | Capabilities                  | Status |
| --- | ----------------------- | ----------------------------- | ------ |
| 22  | `custom-domain-cutover` | (modifies `firebase-project`) | ✅     |

- `custom-domain-cutover`: the app answers on **`resumegraph.io`**, and two things did not follow
  it — `CVGS_CORS_ORIGIN` held exactly one origin (so every API call from the new domain died at
  the preflight), and Firebase Auth's authorized-domain list did not include it (so sign-in was
  refused on the landing screen). Pinning the variable to the new domain would have traded one
  breakage for two, because **preview-channel CORS is derived from a Hosting-style origin** — so
  the configuration now takes a comma-separated **list**, matching any entry and deriving preview
  widening from every Hosting entry. Allowlist semantics, anchored preview match, and the
  refuse-and-report-on-missing-config behavior are unchanged. No LLM cost, no PII.

## Phase 3.9 — The front door

| #   | Change                  | Capabilities                                | Status |
| --- | ----------------------- | ------------------------------------------- | ------ |
| 23  | `public-marketing-site` | `marketing-site` (modifies `design-system`, | ✅     |
|     |                         | `firebase-project`)                         |        |

- `public-marketing-site`: the apex served the **app**, so a first-time visitor met a sign-in
  screen and a crawler met an empty `<div id="root">` — the whole funnel missing its first step.
  Adds `apps/marketing`: a static, framework-free commercial page (what it does, how it works, the
  grounding promise, pricing, FAQ) whose **pricing section is generated from the plan catalog at
  build time**, so the page cannot advertise a price or an allowance the product does not honor.
  Hosting becomes **two targets** — marketing at the apex, the app at `app.resumegraph.io` — which
  also gets the session off any origin that will later grow analytics scripts. The token layer moves
  to `libs/ui-tokens` (new `scope:design`) so both surfaces render one brand from one source.
  **Zero LLM spend**, no PII, no API. One-time cost: everyone signs in again, because Firebase
  persistence is per-origin.

## Phase 3.95 — Seeing production

| #   | Change                 | Capabilities                              | Status |
| --- | ---------------------- | ----------------------------------------- | ------ |
| 24  | `sentry-observability` | `observability` (modifies `domain-ports`, | ✅     |
|     |                        | `tailoring-pipeline`, `firebase-project`) |        |

- `sentry-observability`: the product is deployed and nothing watches it. Two applied changes were
  found only because someone tried the app — `web-auth-signin` (#13), where every request 401'd, and
  `deploy-readiness` (#12), where a secret never reached the runtime — and both would have been one
  error event with an environment tag. Adds error reporting plus **one distributed trace** joining a
  browser interaction to the API request, the **LangGraph node steps** inside it, each model call
  (repair attempts included, as siblings), and each Firestore operation. Token counts by billing
  disposition ride on the model-call spans, so the per-run cost signal that #11 had to reconstruct
  from `console.info` lines finally aggregates. Environments are `production` for main and
  `development` for everything else, previews included. Instrumentation is a **decorator applied in
  the composition root** — no adapter is edited — and `libs/agents` reports node boundaries through
  a new framework-free **`Tracer` port** rather than importing an SDK. **Zero LLM spend change.**
  PII-wise this is the change most able to leak, so it is the change that argues hardest against it:
  no payloads, scalar-and-bounded span attributes, a field-name scrubber, and no Session Replay —
  the uid is the only identifier that leaves the runtime.

## Phase 3.96 — Taking money

| #   | Change              | Capabilities                          | Status |
| --- | ------------------- | ------------------------------------- | ------ |
| 25  | `payments-checkout` | `payments` (modifies `billing-plans`, | ✅     |
|     |                     | `usage-metering`, `user-preferences`, |        |
|     |                     | `marketing-site`, `firebase-project`) |        |

- `payments-checkout`: the product priced itself and could not be bought — `usage/{uid}.plan` was
  written once as `free` and nothing could ever move it. Introduces a provider-agnostic
  **`PaymentPort`** (start a checkout, confirm an approved one, cancel a subscription, turn a signed
  provider notification into a **normalized domain event**), with **PayPal** as the first adapter over
  the REST API directly — Subscriptions v1 for recurring, Orders v2 for one-time, because PayPal's
  Node SDK does not cover Subscriptions at all. The catalog becomes three tiers (Free $0/3, Starter
  $20/30, Pro $50/150) plus a **one-time pack** ($2 for one resume); credits **never expire** and are
  spent only after the month's allowance, both decided in the meter's existing single transaction.
  Buyer-return and webhook are **two idempotent paths to one state**, converging on a
  `payment_events/{id}` guard — PayPal retries a non-2xx 25 times over 3 days. `POST
/payments/webhook` is the API's one unauthenticated route, authorized by a signature over the raw
  body. **BREAKING:** removes `BillingPort`, the Stripe adapter, `UsageMeter.commit`, and the `stripe`
  dependency — metered usage-reporting was the wrong model for prepaid allowances and had never
  executed in any environment. **Zero LLM spend change**; what changes is who may spend. PII: the
  system never becomes a processor of payment data — no instrument, no payer name, no payer contact;
  the uid rides in the provider's `custom_id` and provider references stay out of spans.

## Phase 3.97 — Being able to choose

| #   | Change              | Capabilities                            | Status |
| --- | ------------------- | --------------------------------------- | ------ |
| 26  | `web-plan-selector` | (modifies `billing-plans`, `app-shell`, | ✍️     |
|     |                     | `user-preferences`, `marketing-site`)   |        |

- `web-plan-selector`: #25 made the product purchasable and left the purchase two levels inside
  Settings, while every marketing CTA pointed at the app's bare root — so a visitor who had already
  chosen Pro signed in, landed on Documents, and had to decide again. Plan selection becomes a
  **modal with its own address** (`/plans`, with `?plan=`/`?pack=` naming one entry), the intent
  **survives sign-in**, and a purchasable entry the caller does not already hold proceeds straight
  to the provider's approval screen — keeping "Start on Pro" literally. Marketing CTAs address the
  entry they advertise; the page still starts no checkout, holding no session. The catalog gains a
  **price-ascending order** and per-plan positioning copy (tagline, featured flag) **as data**, so
  no surface decides ordering or emphasis for itself, and the cards are rebuilt to the reference
  design. Prices, allowances, and entitlements are unchanged — the inclusion copy still names only
  capabilities that ship, so the reference design's four unbuilt features are not advertised.
  **Zero LLM spend change**; no endpoint, collection, or provider contract moves. The intent in the
  URL names a catalog id and nothing else, so a shared plan link discloses no PII.

## Phase 3.98 — Telling the truth about the result

| #   | Change                 | Capabilities                          | Status |
| --- | ---------------------- | ------------------------------------- | ------ |
| 27  | `tailored-match-score` | (modifies `domain-model`, `runs-api`, | ✍️     |
|     |                        | `tailoring-ux`, `resume-library`)     |        |

- `tailored-match-score`: the score shown after tailoring was the score of the resume the candidate
  **uploaded**. `gap_analyst` scores the original — its own field description says "BEFORE
  tailoring" — and that single number was then read forever by the interview panel, the review
  panel, the Resumes list and the saved-resume page, so the one moment the score matters ("did this
  help?") answered a different question. Adds a **derived** post-tailoring score: a pure function in
  `libs/core` over what a finished run already holds — which requirements were weak, which of those
  the candidate answered, and which the writer reported `still_missing` — weighted by
  must_have/nice_to_have and bounded by the headroom the original left. **Derived on read, never
  stored**, so every historical run is scored with no migration. Carried by `GET /runs/:id`, `GET
/runs` and one new SSE event, all additive and optional. Deliberately NOT a second `gap_analyst`
  pass over the writer's output: that would be more independent and would cost an extra Sonnet call
  on every completed run, forever. **Zero LLM spend change**; no prompt, node, model-output schema,
  Firestore field or index moves. No PII added — the derivation reads ids, an evidence enum and
  whether an answer was non-empty, never resume text.

## Phase 4 — Retention & safety gate

| #   | Change                   | Capabilities                                                                                              | Status |
| --- | ------------------------ | --------------------------------------------------------------------------------------------------------- | ------ |
| 28  | `pii-retention-deletion` | `data-retention`, `account-deletion`, `personal-data-export` (modifies `resume-intake`, `marketing-site`) | ✅     |

- `pii-retention-deletion`: retention TTL + hard-delete path across Firestore (runs, **resume
  library**, **`cover_letters`**), Cloud Storage — including the `resumes/{owner}/…` originals —
  and rendered artifacts, plus the account-deletion flow the Preferences danger zone (#16) routes
  to. **#29 adds one field to its scope**: `runs/{id}.presentation` holds the candidate's own edits
  (resume text) and lives on the run document, so the existing run deletion already removes it —
  but the proposal must name it rather than leave it unstated. **#38 adds to its scope**: the
  rendered artifacts under `exports/{owner}/…` are derived PII — they carry their own bucket
  lifecycle, and deleting a run must delete every artifact rendered from it. Ordered after the data-producing features exist — now including the redesign's saved resumes
  and cover letters; together with #8 it forms the pre-launch safety gate. **#25 adds to its scope**:
  account deletion must also cancel a live subscription, and the proposal must state which
  uid-keyed financial fields survive deletion and under what legal basis. **Phase 6 adds the
  hardest case to its scope**: `career_profiles/{uid}` (#39) is the one collection in the product
  with **no TTL by design** — a career record that expired would silently destroy what the candidate
  built — so retention here is "until the owner deletes it", the owner is given a delete that does
  not require deleting their account, and account deletion must remove the record. #41 adds the
  `pending_merges` collection, which is the opposite case: it holds two full resumes and expires on
  its own, TTL'd from the start rather than retrofitted — the deployment needs a Firestore TTL policy
  on its `expires_at` field, because a proposal the API merely refuses to return still holds the
  resumes. Account deletion removes any outstanding proposals. #43 adds the statement that **interview answers
  captured as evidence are retained on the record's terms, not the run's** — the one place in the
  product where personal data's lifetime is deliberately extended, which the proposal must name
  rather than inherit.
- **As built:** one `DATA_INVENTORY` in `libs/core` states every store's retention, legal basis and
  fate on account deletion, and tests hold the adapters, the TTL policies and the privacy policy to
  it. The standard is GDPR / UK GDPR applied to **every user globally**, with LGPD's 15-day answer.
  Uploaded originals are **no longer stored** (nothing read them). PDFs are keyed under their
  document and deleted with it. `DELETE /me` (recent sign-in) suspends the identity, cancels a live
  subscription, erases everything, holds financial records 10 years with no contact data, and
  deletes the identity last; an hourly sweep retries failures and makes a final pass once every
  earlier token has expired. `GET /me/export` is the owner's full JSON copy. The policy lives in
  `docs/data-protection.md`, and both language versions of the privacy policy and terms describe
  the new state. Inactive-account expiry is deferred to #97 (needs email).

## Phase 5 — Templates & export

| #   | Change                       | Capabilities                              | Status |
| --- | ---------------------------- | ----------------------------------------- | ------ |
| 29  | `resume-template-editor`     | `template-rendering`, `template-editing`  | ✅     |
| 30  | `resume-document-formatting` | (modifies `template-editing`,             | ✅     |
|     |                              | `template-rendering`, `billing-plans`)    |        |
| 31  | `resume-editor-surface`      | (modifies `template-rendering`,           | ✅     |
|     |                              | `template-editing`, `resume-library`)     |        |
| 32  | `executive-template`         | (modifies `template-rendering`)           | ✅     |
| 33  | `compact-template-rail`      | (modifies `template-editing`,             | ✍️     |
|     |                              | `template-rendering`)                     |        |
| 34  | `editor-performance`         | (modifies `template-editing`,             | ✍️     |
|     |                              | `template-rendering`, `firebase-project`) |        |
| 35  | `editor-usability`           | (modifies `template-editing`)             | ✍️     |
| 36  | `document-styling`           | (modifies `template-editing`,             | 🔨     |
|     |                              | `template-rendering`, `domain-model`)     |        |
| 37  | `document-composition`       | `document-composition` (modifies          | ✍️     |
|     |                              | `domain-model`, `template-editing`,       |        |
|     |                              | `template-rendering`,                     |        |
|     |                              | `resume-knowledge-base`)                  |        |
| 38  | `resume-pdf-export`          | `pdf-export` (modifies                    | ✍️     |
|     |                              | `template-rendering`, `template-editing`, |        |
|     |                              | `firebase-project`)                       |        |

The originally-planned `template-gallery-export` bundled two changes' worth of work — a template
gallery and a server-side PDF renderer — behind one order number. They are **split**, because the
gallery is a pure front-end data operation over the `ResumeObject` and the renderer is a real
browser engine rendering the templates that already exist. `template-rendering` is owned by #29;
`pdf-export` is introduced by #38.

- `resume-template-editor`: the structured resume finally becomes a **document**. A framework-free
  **template catalog** in `libs/core` (data, the way `PLANS` is data) plus the first renderer — a
  Harvard-style Letter page: centred header, rule-underlined section headings, two-column entry
  rows, hanging-indent bullets, inline skills lines — rendered in **paper colours in both app
  themes**, because the artifact is printed and read outside the product. The document is
  **editable, text only**: a Craft.js editor at `/resumes/:id/design` where the candidate retypes
  any text and adds/rewords/removes bullets, and where the design is not merely locked but
  **unaddressable** — no node accepts a style prop, no node is a drop target, `connectors.drag` is
  never called. What persists is a **domain overlay of `ResumeObject` field paths**, never the
  editor's node tree: template-independent (so switching templates loses nothing and costs **zero
  LLM tokens**), Zod-validated, and stored beside — never over — the writer's output, so the
  grounding record stays intact and an edit stays reversible. Adds `PUT
/runs/:id/presentation` (owner-scoped, **unmetered**, no model call). Reads the
  `template_export` entitlement `payments-checkout` (#25) recorded and nothing had honored,
  gating the **print/export** action only — not template choice, not editing — so Starter and Pro
  finally advertise something true. **Zero LLM spend change**; the overlay is resume text, lives on
  the run document it belongs to, and is therefore deleted by #28's existing run deletion.
- `resume-document-formatting`: #29 made the design **unaddressable**, which was right for one
  template and too strict a minute after a candidate opens the screen — they could not choose a
  typeface, could not fit the document to one page, and could not see where page two began until
  the print dialog. Adds a **formatting toolbar**: document typeface, size **scale** and ink, plus
  bold / ink / alignment for the selected line. Every set is **curated data in `libs/core`** — six
  ATS-vetted system typefaces, a named ink palette, a scale bounded 85–120% — so no reachable
  combination contradicts the template's advertised ATS guarantees and the rail's claim stays true.
  Formatting is **per field, never per word**: no mark model, so the stored resume remains the
  strings the writer produced and copy-out, ATS extraction and #31's renderer all keep reading them
  unchanged. The canvas becomes **discrete Letter sheets** whose breaks match the print stylesheet,
  paginated by pushing blocks rather than re-parenting them — Craft nodes never remount, so a
  repagination cannot cost the candidate a keystroke. Rides entirely in the presentation overlay:
  **no API change, no new collection, no migration**. **Zero LLM spend change.**
- `resume-editor-surface`: the editor worked and did not look like it — the first ~370px were a
  title block, a duplicate back link, a lone save bar and a hint line, and only then the document.
  Renames **Design → Editor** (heading and URL, with the old address redirecting), collapses the
  header, and folds save into the formatting bar with a **Download** menu beside it offering the
  formats the product really produces — page-accurate PDF via the print path and ATS-safe plain
  text — while **listing `.docx` as unavailable** rather than hiding the gap. The rail becomes a
  proper **chooser** (card per template, Harvard selected by default) with the description under it
  and ATS-safe-by-construction moved **last**, because reassurance is read once and a chooser is
  why the rail exists. Adds a `templates/{id}` Firestore collection carrying **operator config
  only** — enabled, order, featured, badge — layered over the code catalog by a pure
  `resolveTemplates`, so availability changes without a deploy while the **renderer-bound facts
  stay in `libs/core`**: a row cannot change how a renderer draws, and an ATS guarantee that is not
  verifiable in code is not a guarantee. Resolution can never return empty, and disabling a template
  removes it from the chooser but never restyles a resume already using it. The collection needs
  **no security rule** — same reasoning already recorded for the payment collections. **Zero LLM
  spend change.**
- `executive-template`: the **second** template, and the first real test of the claim the
  architecture has made since #29 — that a template is a renderer over `ResumeObject`, that
  switching costs zero tokens, and that the overlay is template-independent. Built to a supplied
  reference: navy header band with a derived monogram, small-capital headings over hairline rules, a
  **two-column skills list**, and the reference's remaining sections. Its ATS guarantees are **its
  own and do not claim a single column** — the columns are CSS columns over ONE list, so the text a
  parser extracts stays linear, which is the distinction that makes a multi-column resume safe. Two
  things the reference prints have no home in `ResumeObject` — a per-entry location, and languages as
  a list — and neither is invented: languages come from the skills group that names them, entry
  locations are omitted, and both are recorded as the `domain-model` question they are rather than
  smuggled in as a template change. Ships alongside a **paginator fix**: pushes are verified against where blocks actually
  land and corrected, because predicting the distance was wrong twice — collapsing margins swallow
  part of it, and multi-column blocks settle to a different height — which had left a section heading
  floating in the gap between two pages. Stored by `api:seed-templates`. **Zero LLM spend change.**
- `compact-template-rail`: the chooser, resized for a catalog that now holds more than one. Each
  card drew a **page-sized** miniature — ~19rem per template at the rail's width — so two templates
  pushed the description and the guarantees off the screen, and the same generic drawing was reused
  for both, making the control whose job is telling templates apart assert a sameness that is false.
  The miniature becomes **the template's own**, owned in the template's folder and typed
  `Record<TemplateId, …>` so a catalog entry without one cannot compile; the cards go two-up and the
  chooser drops to about a fifth of its height; the page size leaves the card (every template is US
  Letter — repeating it distinguishes nothing) and joins the selected template's description; and
  the ATS guarantees become a **native disclosure, closed by default**, which is what #31's own
  "read once and then never again" argument implies. Kept out of `registry.ts` so the chooser does
  not import both Craft.js documents to draw a 5rem picture — the coupling that left the rail with
  no test of its own, which is how two identical miniatures shipped. **Zero LLM spend change.**
- `editor-performance`: the editor works and costs too much to. A keystroke repaginates the whole
  document — up to four measuring passes, each clearing and re-reading every block, each followed by
  up to three write→read corrections — because the `queueMicrotask` guard coalesces the renders
  inside one task and never across keystrokes. The memo that exists to keep a selection alive is
  defeated by every keystroke, because `setEdits` closes over `edits`. And the whole editor is built
  on a page-builder whose every feature the design deliberately refuses: no drag, no drop, no
  toolbox, and an overlay of **resume field paths** rather than the library's node tree — yet the
  bundle carries its drag-and-drop engine, a collector per node, and an **unbounded undo timeline**
  nothing is wired to. `@craftjs/core` is **removed** in favour of a path-keyed field store, so a
  keystroke re-renders one field and writes through the diff instead of rediscovering the overlay by
  walking every node; pagination is gated on the flow's height, coalesced per frame, and corrects
  only what moved; page geometry collapses from TypeScript constants plus restated print rules into
  **one CSS definition** — the contract #38 renders against; template renderers load on demand; the
  read-only view stops instantiating an editor; and the app finally declares a cache policy instead
  of taking Hosting's one-hour default on both its immutable assets and its entry document. The
  addressability guarantee **strengthens**: it stops being four predicates returning `false` and
  becomes the absence of a mechanism. No stored document, endpoint or pixel moves. **Zero LLM spend
  change.**
- `editor-usability`: the editor is correct and hard to use, and every complaint is visible in the
  code rather than inferred. **Nothing looks editable** — `EditableText` is a bare `<span>` until
  selected, so the whole feature is announced by one sentence of prose; a candidate who does not read
  it never learns the resume can be changed. **Work is saved only if you notice an icon** — save is
  manual and the control is an unlabelled 16px glyph, with a `beforeunload` dialog as the only thing
  between an hour of edits and losing them, on an endpoint that is unmetered and calls no model.
  **There is no undo** — removing a bullet is one destructive click, and #37 makes that far worse.
  **Editing is mouse-only** — no Tab between fields, and Enter at the end of a bullet does nothing.
  **The page cannot be fitted to the screen** — the canvas is a fixed 8.5in and the only size control
  changes the _resume's_ type scale, so a candidate who shrinks the text to see the whole page has
  silently altered their document. Adds hover affordance, autosave with a plain-language state,
  bounded undo/redo with typing coalesced into steps, full keyboard editing (IME-safe), and a view
  zoom that is never stored. **Reverses an earlier call in #34**: deleting the unused undo timeline
  is right, leaving the product with no undo is not. Every affordance is chrome — absent when nothing
  is selected, and asserted absent from print. **Zero LLM spend change**; no endpoint, schema or
  stored value moves.
- `document-styling`: #30 established that a node may accept **bounded formatting drawn from a
  catalog** and let the template's stylesheet decide what it means — then built that footing for
  typeface, ink and type scale only. Spacing and colour were left out, so the only way to close a
  gap above a section is to shrink the whole document's text. Adds **section spacing**, document
  **density**, an **accent** colour, and **themes** — every one of them a name (`roomy`, `md`,
  `navy`) resolved to a measurement by the template's own CSS, so `roomy` may mean different
  millimetres in Executive than in Harvard. The accent reuses the **existing** ink palette rather
  than adding a second vetted-for-greyscale-print list. A theme **writes concrete values and is not
  stored**, so a document's appearance never depends on a definition that can change after it was
  saved — the same reasoning that makes #37's render version necessary. Bounded, therefore
  enumerable: a test walks the full product of typeface × scale × ink × accent × density × section
  spacing per template and checks each against that template's advertised `ats` list, which is what
  the bounding is _for_. Every field is optional and additive — **no migration, and zero pixels move
  until somebody touches a control**. **Zero LLM spend change.**
- `document-composition`: a candidate cannot remove a section they do not want, nor add one the
  writer had no field for — because **a section is not a thing in this system**: which sections
  exist, in what order and under what heading is hard-coded in each template's JSX. Makes the
  document's structure data. The presentation gains an ordered **composition**; removal is
  **omission, not deletion**, so re-adding restores the content and its edits and a template switch
  loses nothing. Templates stop hard-coding sections and declare a **block vocabulary** instead, so
  an added Projects section comes out in Harvard's rules-and-hanging-indents or Executive's
  small-caps — and adding a section type touches no template. Addable sections are a catalog
  **derived from the knowledge base's `standard-headings` rule**, so the product cannot recommend a
  heading its own rulebook calls ATS-hostile; a custom heading is permitted with its cost stated,
  because refusing would override the owner and hiding would be a lie. New sections arrive with
  **placeholder guidance that can never become content** — never stored, never exported, never
  extractable, and an all-placeholder section is omitted from the export and reported, so nobody
  sends an employer "Describe the project here". Fixes two defects the feature makes fatal:
  overlay paths become **identity-addressed** (ids minted by the **server**, never the model — no
  tokens, no fabrication surface) instead of positional, which under a reorderable document would
  silently re-target every stored edit; and the presentation becomes **versioned**, which is what
  **closes the font-reflow gap** #38 would otherwise open. **BREAKING** on stored data, migrated
  v1→v2 purely on read, with `render(migrate(v1)) == render(v1)` as the acceptance criterion.
  **Zero LLM spend change.**
- `resume-pdf-export`: the export is `window.print()`, so the product's final artifact is whatever
  the candidate's browser and printer driver decide. The planned replacement — authoring every
  template a second time in `@react-pdf/renderer` — is **dropped**: two definitions of a template
  can be checked for drift but can never be identical, and the requirement is that the downloaded
  file **is** the rendered document. Instead the templates move to `libs/resume-templates`, and
  `apps/api` builds one **self-contained** HTML document from the same components, the same
  stylesheets, the same geometry and the **same paginator** (differing only in the sheet gap, which
  is zero on paper) and hands it to a separately deployed, stateless **headless-Chromium** service —
  stock **Gotenberg**, pinned by digest, holding none of our code, so Chromium's process lifecycle,
  crash recovery and health checking are a dependency's solved problem rather than this change's
  backlog. Fidelity stops being a test and becomes the architecture. The one thing that
  has to change for it to be true: the six typefaces are declared today as **system stacks**, so a
  resume already renders differently on every OS — the product starts **shipping the fonts it
  names**, metric-compatible where such a face exists, which can shift where an existing resume's
  page break falls. Adds an owner-scoped, entitled, **unmetered** `POST /runs/:id/export` behind a
  `DocumentRenderer` port; the service is private to the API's service identity, holds nothing, and
  never receives a credential or a URL. Renders are cached on a hash of exactly what determines the
  bytes — including a renderer version — and expire. **Zero LLM spend change**; PII-wise it opens a
  new compute surface, which is why that surface is stateless, private, and logs no payload. #28
  gains the exports prefix.

## Phase 6 — One resume behind every resume

The product has always started from a document the candidate hands it, so it re-learns the same
career on every job and throws away the interview answers that were the most expensive thing it
collected. This phase makes the candidate's career a **record the product keeps** — one per account,
accumulated from the resumes they upload, the resumes they produce here, and the answers they give —
and makes tailoring read it instead of asking for a file.

Ordered so that each change lands something usable and nothing is exercised for the first time behind
a model call: the record, then the way to build one by hand, then the way to build one from documents
(the only change here that spends tokens), then the rule that answered experience lands at the job the
candidate names, then the flow that reads it, then the loop that keeps it current. Depends on #37 for identity-addressed field paths — provenance on positional paths would
silently re-attribute one job's evidence to another — and on #40's surface being in place before #41
merges anything into it. #42 makes the answers #41 folds in placeable at all.

| #   | Change                        | Capabilities                           | Status |
| --- | ----------------------------- | -------------------------------------- | ------ |
| 39  | `career-profile-core`         | `career-profile` (modifies             | ✍️     |
|     |                               | `domain-ports`, `domain-model`)        |        |
| 40  | `global-resume-surface`       | `global-resume` (modifies `app-shell`, | ✍️     |
|     |                               | `template-editing`)                    |        |
| 41  | `profile-ingestion`           | `profile-ingestion` (modifies          | ✍️     |
|     |                               | `career-profile`, `usage-metering`,    |        |
|     |                               | `billing-plans`)                       |        |
| 42  | `answer-attribution`          | `answer-attribution` (modifies         | 🔨     |
|     |                               | `tailoring-pipeline`, `runs-api`,      |        |
|     |                               | `tailoring-ux`, `career-profile`)      |        |
| 43  | `interview-record-enrichment` | `record-enrichment` (supersedes        | ✍️     |
|     |                               | `profile-first-tailoring`)             |        |
| 44  | `profile-learning-loop`       | (modifies `career-profile`,            | ✍️     |
|     |                               | `tailoring-ux`, `global-resume`,       |        |
|     |                               | `user-preferences`)                    |        |

- `career-profile-core`: the second long-lived record in the product, after the account. One
  **career profile** per owner holding the candidate's career as a **`ResumeObject`** — not a second
  resume shape, because the schema imposes no length limit (length is a knowledge-base rule about a
  document sent to an employer) and reusing it buys the templates, the editor, the paginator and the
  serializer for free. Around it: the `sources` it was built from, `provenance` linking a field to
  what supports it, and an **evidence log** of answers confirmed in the candidate's own words.
  `resumeToText` **moves to `libs/core`** — it is a pure function the server needs and could not
  reach. Adds `CareerProfileStore` (named in full; `ProfileStore` is the _account_ profile from #7)
  and `GET`/`PUT`/`DELETE /career-profile`, owner-scoped, **unmetered**, no model call. A monotonic
  `version` with **optimistic concurrency**, because three later changes write this record and two of
  them are asynchronous — last-write-wins is fine for a formatting overlay and not for the
  accumulated record of a career. **Zero LLM spend.** PII: this creates the densest and
  longest-lived personal data in the product, retained **until the owner deletes it** — stated
  rather than assumed, with a self-service delete that does not require deleting the account. #28
  gains `career_profiles`.
- `global-resume-surface`: the record, made visible and creatable. A **Global resume** section
  **first** in the sidebar — above Documents, because navigation should read in the direction the
  data flows. Three honest states: no record, a record, a failure. **Start from scratch** asks only
  for the name and the contact details the candidate chooses to show, then drops them into the
  editor on a document whose sections carry #37's **placeholder guidance** — the mechanism #37 built
  for added sections, used for a whole document, so a candidate with no resume at all can finally
  use this product. The editor **stops being bound to a run**: it takes a resume, a presentation and
  a save function from its caller, with the tailored path passing exactly what it already had — a
  refactor whose acceptance criterion is that the existing editor tests pass **unmodified**.
  Provenance becomes visible (sources panel, per-field on selection), the unbounded retention is
  stated **where the candidate can act on it**, and export is deliberately **absent and explained**:
  the record is longer than any ATS guarantee holds for and is not a document to send. **Zero LLM
  spend.**
- `profile-ingestion`: the only change in this phase that spends tokens. Folds a document or a
  finished run into the record — and is designed almost entirely around making the merge unable to
  invent. Matching is **deterministic first** (employer + title + dates after normalization; bullets
  identical after normalization), so most re-uploads settle with **no model call at all**, and a
  previous run needs **no structuring call** because its resume is already structured. What the
  model does get returns a **plan expressed as identifiers** — "incoming entry _x_ is existing entry
  _y_", "incoming bullet _b_ duplicates _c_" — drawn from a closed set that was in its input and
  applied by a **pure function**. There is no field in the output through which prose could arrive,
  so "the merge cannot invent" is a **type, not a prompt**; the property test asserts every string in
  the result appears in an input. Disagreements between sources become **conflicts the candidate
  resolves** — never "prefer the more recent", which assumes recency implies accuracy. A merge is
  **proposed server-side and applied on review**, never round-tripped through the client, and expires.
  Metered as its **own allowance**, not the tailoring run's: a plan advertising 30 tailored resumes
  that spends one on an upload has made its own advertisement false. #28 gains the pending-merge
  collection.
- `answer-attribution`: the interview learns to ask **where**. Until #41 the `writer`'s choice of
  which job to hang an answered experience on was contained on one tailored resume; #41 folds a
  finished run into the record, and the merge matches _entries_ by employer/title/dates without ever
  re-examining whether a bullet belongs inside the one it arrived in — so the guess became a fact in
  the record with **no TTL**, with provenance attesting it. Which job an experience happened at is
  not derivable from the answer and is not a judgement call; it is something only the candidate
  knows. So each question now carries the roles the run is grounded in as a **closed list drawn from
  the record**, the candidate names one, several or none, and **nothing is pre-selected** — a default
  here is a guess wearing their confirmation. An answer tied to no role may colour the summary and
  the skills and may **never** become a bullet under an employer nobody named. The writer then
  **declares** what it used (`answer_placements`: entry index + requirement ids, a closed vocabulary
  carrying no prose), and a declaration the attribution does not support is **rejected into the
  node's existing repair budget** rather than written. Roles are addressed by a key derived through
  the **same normalizers the merge matches on**, so attribution and merging cannot disagree about
  what one job is, and a key that stops resolving degrades to **unplaced, never to a guess**.
  **Zero additional LLM calls, no new node, no new port**; the check is a pure function and the
  prompt grows by one line per answer, with `cvgs.placements_rejected` on the span so a regression
  is visible before it is expensive (#11's lesson). Does not depend on #37: `roleKey` is the honest
  interim for durable entry ids, and #37 replaces it in exactly one function.
- `interview-record-enrichment`: the loop, closed in both directions, and the change that
  **supersedes `profile-first-tailoring`** (removed rather than left to overlap it). Tailoring
  **starts from the record** when there is one — no file to find, no extraction call, and a
  grounding text that is byte-identical across postings, which is the prefix #11 built the cache
  layout for. Uploading stays a choice, and a supplied document still drives that run. Going the
  other way: the bullet the writer **already wrote** for an affirmative, attributed answer is
  carried into the record at the role the candidate named — **harvested, not regenerated**, so the
  tailored resume and the record cannot disagree about what the candidate said, and so the happy
  path costs **zero additional model calls**. `AnswerPlacement` gains a `bullet_index`; `bullets`
  stays `string[]`, which is what the side-channel was for. Duplication is refused by normalized
  comparison **scoped to one role**, with `profile_merger` consulted only for the residue, batched
  once per run — a prompt proportional to one job rather than a career. Re-applying a run replaces
  its own earlier contribution, keyed by the `ProfileSource.ref` the record already stores, so
  "add, edit, add again" cannot manufacture duplicates. The line between automatic and offered is
  **consent, not convenience**: an answered experience was just stated by the candidate and lands
  automatically; an uploaded document is bulk prose nobody read in this context and is **offered**
  through #41's existing proposal-and-review, never taken. **No new node and no tool** — the graph
  stays `job_analyst → gap_analyst`, because record maintenance is a different aggregate on a
  different trigger, and nothing here is the model's to decide. Near-duplicate accumulation across
  many rewordings is **bounded, not solved**, and says so.
- `profile-learning-loop`: closes the loop, and nothing writes the evidence log until it does.
  Confirmed answers from a **finished** run become evidence on the record — **verbatim**, only what
  the candidate personally typed, never the writer's prose, which reaches the record only through
  #41's reviewed ingestion. The interview then shortens **because `gap_analyst` scores a fuller
  source**, not because a rule of ours suppressed a question: a second judgement of coverage would
  disagree with the first eventually, and the wrong one would win silently. The shortening is
  **stated** ("N requirements your record already covered"), because a flow that quietly got shorter
  reads as a flow that lost something. Capture is **automatic and made legible instead**: disclosed
  at the moment it happens, itemized on the record's screen, **individually deletable**, and
  switchable off in settings — a prompt at the end of a long flow is dismissed, not consented to.
  Deletable but **not editable**: it is a record of what the candidate said, not a draft of what they
  would prefer to have said. **Zero LLM spend**, and likely a saving — a shorter interview is fewer
  questions and less writer input. PII: this is where answers stop expiring with their run and start
  being kept until deleted, which #28's scope must state.

## Phase 6.5 — Two more templates

| #   | Change              | Capabilities                    | Status |
| --- | ------------------- | ------------------------------- | ------ |
| 45  | `meridian-template` | (modifies `template-rendering`) | 🔨     |
| 46  | `cobalt-template`   | (modifies `template-rendering`) | ✅     |

- `meridian-template`: the **third** template, and the first that is genuinely **two columns** — a
  full-bleed charcoal crown band with a rule-flanked monogram over the name in serif small capitals,
  a terracotta contact rule beneath it, then a body divided by a full-height hairline into a main
  column and a keyword sidebar, with a marker on the hairline beside every sidebar heading. Built to
  a supplied reference and to its **measured** geometry and sampled palette, not to an estimate of
  them. Its ATS guarantees are its own and are a **disclosure rather than a reassurance**: Executive
  (#32) could truthfully say its columns are visual and its extracted text linear, and that phrasing
  would be a lie here — so Meridian states that it is two columns and that the main column is
  written first, and a test holds the renderer to it. Forces `PagedSheet` to grow the notion of
  **independent flows**: pagination has always pushed blocks down one continuous flow with a single
  running offset, which is not an approximation for a side-by-side page but wrong for one, so a
  block's flow is now its nearest `[data-flow]` ancestor and each flow carries its own offset and
  sheet counter. A template declaring no flow is one flow, which is the arithmetic already there —
  Harvard and Executive are measured by the same code path, not a new one. **Zero LLM spend change**;
  no schema, endpoint, collection or stored-document shape moves, and an overlay written under any of
  the three templates applies unchanged under the others. No PII added.
- **Why it is appended rather than inserted beside #29–#38.** It depends only on applied work
  (#29 the renderer contract, #30 the paged canvas, #31 the chooser, #32 the second template) and on
  nothing in #33–#44. Inserting it at #33 would renumber eleven authored changes and rewrite ~130
  `#nn` cross-references in their proposals and designs — churn with a real chance of silently
  wrong references, bought for nothing. The ordering rule's binding constraint is dependency, and
  this change has none pending.
- `cobalt-template`: the **fourth** template and the second that is genuinely two columns — a
  cobalt hexagonal **crest** carrying derived initials beside the name in a display serif, a
  hairline closing the header, then a body of two columns with **no divider**: a narrow rail on the
  **left** carrying the summary, the technical skills and the education, and a wide column carrying
  the work history. Every section heading is set in the accent and underlined by a hairline
  spanning its own column. Built to a supplied two-page reference and to its **measured** geometry
  and sampled palette (`#1f58bc` / `#252525` / `#e9e9e9`), read off the images rather than judged.
  Two things make it more than a fourth arrangement. **It is the first template that makes no
  printed mark that is not ink** — no band, no fill, no reversed type, every mark a glyph, a border
  or a stroked outline — so it prints completely with background graphics **disabled**, which is a
  guarantee Executive and Meridian cannot make and which is checked in the stylesheet rather than
  by eye. And **its rail is on the left and carries the candidate's degrees**, so it rewrites the
  reading-order requirement #45 authored: "the main column is written first" was statable only
  because Meridian's main column is also its left one, and the property that was doing the work is
  that a structural two-column template writes its columns **in the order the page shows them** —
  making document order, extracted text, the printed text layer and the editor's keyboard order one
  order. Meridian satisfies the generalised rule with no code change. **Consumes** #45's paginator
  vocabulary (`data-flow`, `data-split`, `data-keep-with-next`) and adds none — asserted by a task,
  because needing none is the evidence that #45 generalised in the right direction. **Zero LLM
  spend change**; no schema, endpoint, collection or stored-document shape moves, `TemplateIdSchema`
  gains a member additively, and an overlay written under any of the four templates applies
  unchanged under the others. No PII added.

## Phase 6.6 — The editor's controls

| #   | Change                | Capabilities                  | Status |
| --- | --------------------- | ----------------------------- | ------ |
| 47  | `editor-control-rail` | (modifies `template-editing`) | ✅     |

- `editor-control-rail`: the editor splits "how this document looks" across two surfaces and has
  **starved one and overloaded the other**. The rail (`13rem`) holds the template chooser and
  nothing else, running out of content about a third of the way down; the action bar holds
  everything else, including two groups that both end in **six identical ink swatches, adjacent in
  one strip** — labelled, and the labels were not enough — one of which is **disabled for most of a
  session**. #36 makes it worse by adding density, accent and a theme picker to that same bar. This
  change makes the rail the document's **control column**: labelled sections for the **template**
  (chooser, description, guarantees — internal order untouched), the **typography**, and the
  **selected line**. **Sections, not tabs**: the vertical room already exists, a tab hides the
  document's settings behind a click, and a "this line" tab would be empty most of the time. The
  structural fix for the ink rows is that a document control and a line control **never share a
  group** — the honest claim, not the neater "never on screen together", which is false while a line
  is selected. The line section is **always named** and carries the instruction in place of its
  controls, which is how the affordance survives losing its disabled state and how the instructional
  line above the document is deleted. It is **pinned to the foot of the rail** while a line is
  selected, so formatting is never a scroll away from the click that asked for it. The bar reduces
  to **save and export**. Overlaps #36, which is ordered first and whose requirement is
  placement-agnostic: no spec conflict, a task-level sequencing note instead. **Zero LLM spend**; no
  schema, endpoint or stored-document shape moves; no PII.

| 48 | `editor-tabbed-rail` | (modifies `template-editing`, | ✅ |
| | | `template-rendering`) | |

- `editor-tabbed-rail`: **reverses #47's central decision, with a reason rather than a
  re-argument.** #47 rejected tabs because a tab hides state and a "this line" tab would be blank
  most of a session; seen in use, the stacked column runs chooser → description → guarantees → type
  → note → line, which is longer than a laptop viewport and pushes the document below the fold. The
  objection is answered by a mechanism that was not on the table then: **the tab follows the
  selection.** Two tabs — **Templates** and **Design** — and selecting an editable part of the
  document brings forward the controls that act on it, so the hidden tab is never the one you want.
  The switch is deliberately **asymmetric**: deselection moves nothing, and a tab the candidate
  opened by hand holds until the selection changes, or the tab bar would be a control that does not
  work. The **ATS disclosure becomes a badge** on each card stating the one property that
  distinguishes the templates and that a screener reads differently — how many columns — and the
  badge is also how the full guarantees are read, so the product's trust claim moves rather than
  lapses. That badge forces `columns` into the catalog as **structured data**: it is a
  renderer-bound fact, and producing it by matching `/two columns/i` against guarantee prose would
  make it silently wrong the first time a sentence was reworded. Also: the document becomes the
  first substantial thing on the screen, and **nothing the chrome does may move it** — not a tab of
  a different height, not the line controls appearing, not scrolling. **Zero LLM spend**; no schema,
  collection or stored-document shape moves (`columns` is a response shape, never anything at rest);
  no PII.

## Phase 6.7 — The shell

| #   | Change                      | Capabilities           | Status |
| --- | --------------------------- | ---------------------- | ------ |
| 49  | `shell-collapsible-sidebar` | (modifies `app-shell`) | ✅     |

- `shell-collapsible-sidebar`: the sidebar collapses to an **icon rail** on wide viewports, the
  choice persists on the device, and a top-bar control and a keyboard shortcut both reach it. The
  **expanded** sidebar is untouched — a candidate who never collapses it cannot tell the change
  happened. Proposed as "adopt `shadcn/ui`"; the review that gated it is recorded in `design.md`,
  decision 1 and is worth reading before anyone proposes it again. **Security was not the
  objection**: every package `shadcn init` installs is advisory-clean, and shadcn is not even a
  runtime dependency — the CLI copies source in. **Performance was not the objection either.** The
  objection is duplication: shadcn components ARE Tailwind utility classes, this app has no Tailwind
  and a complete applied design system (`web-design-system` #14 — 261 lines of tokens, 925 of
  primitives, 20 components), so adopting it ships a **second styling system** and then overrides
  nearly all of its tokens to arrive back at the design already in the repo. So the change takes the
  behaviour and leaves the library: **no new dependency, no bundle growth**, which is a requirement
  rather than a hope and is checked at close-out. The collapsed width is `--sidebar-w` itself, so
  the shell grid, the drawer and the editor's layout follow without being told. The one requirement
  that is not about layout is that a collapsed row keeps its **accessible name** — an icon rail that
  drops its labels is the failure mode of this pattern, and `display: none` is how it is usually
  shipped by accident. Deliberately leaves open whether **Radix** should back the hand-rolled
  interactive components (`Dialog`, `Tabs`, `SegmentedControl`, the download menu), where
  focus-trapping and roving tabindex are genuinely hard — that is a real question and its own
  change. **Zero LLM spend**; no schema, endpoint or stored-document shape moves; no PII.

## Phase 6.9 — Commerce

| #   | Change               | Capabilities                          | Status |
| --- | -------------------- | ------------------------------------- | ------ |
| 50  | `plans-pricing-page` | `plan-selection` (takes ownership     | ✅     |
|     |                      | from `app-shell`; modifies            |        |
|     |                      | `billing-plans`, `payments`,          |        |
|     |                      | `marketing-site`, `user-preferences`) |        |

- `plans-pricing-page`: plan selection stops being a **modal** and becomes a **page**. #26 was
  right that there must be exactly one surface — it was wrong that a dialog could be it: the screen
  where money is decided has no address to link, share, crawl, or point an ad at, and the marketing
  site was already deep-linking into a dialog opening over whatever happened to be behind it. The
  one-surface rule, the catalog-driven order and emphasis, and "your current plan is not
  purchasable" are all **kept**, restated by the new `plan-selection` capability, which **takes
  ownership from `app-shell`** — the shell now routes and owns nothing commercial. Deliberately
  deleted rather than moved: **a URL that starts a checkout**. `?plan=pro` selects and highlights;
  the buyer presses the button. Commercially it becomes **two cards** — Free, and Pro with the term
  chosen on the card (monthly $29.95, quarterly $22.95, annual $20.95 per month) — because a third
  tier differing only by allowance makes the buyer do arithmetic before they can choose, and the
  usual result of that arithmetic is a closed tab. **Starter is retired, not deleted**: `sellable`
  and enforceable are separated, because deleting it stops `planLimit('starter')` resolving and
  drops paying subscribers to the free allowance while their subscription keeps renewing. Every
  savings figure is **derived** — the reference design's "SAVE 41.03%" is a typed string that
  becomes a lie on the next price change, on the one page whose whole job is to be trusted about
  money. A fourth **On demand** tab answers the largest reason a job seeker bounces off a
  subscription ("I only need one resume") with a slider at **$0.39 a credit**, cover letter
  included; `min_quantity` is catalog data because a provider's per-transaction fee exceeds a
  one-credit sale. And the calculator **says when Pro is cheaper** — above ~77/month it is, below it
  on-demand genuinely is, and a product whose central promise is that it never invents anything
  about your history cannot quietly take the larger number. **Zero LLM spend**; no stored-document
  migration (a subscription without a term reads as monthly, which is what it is); no PII.

## Phase 7 — Shared surfaces

| #   | Change                   | Capabilities                            | Status |
| --- | ------------------------ | --------------------------------------- | ------ |
| 51  | `checkout-page`          | `checkout`, `billing-components` (both  | ✍️     |
|     |                          | new; modifies `payments`)               |        |
| 52  | `billing-components-lib` | `billing-components` (modifies, with    | ⬜     |
|     |                          | `marketing-site`, `monorepo-workspace`) |        |

- `checkout-page`: the product could be priced but not paid for in place — #50 ends at a button
  that hands the buyer to the provider's own domain, because `PaymentPort.startCheckout` returns
  an `approval_url` and nothing else. Everything worth checking before spending money is on the
  page the buyer is leaving. This adds a **`/checkout` page** that reads its selection from the
  link (`?plan=<id>&term=<term>` or `?credits=<n>`, through the `parseCheckoutIntent` that
  already refuses stale, retired, ambiguous and out-of-range links) and derives **every amount
  from the catalog, server-side**. No price is encoded in the URL, which is what makes a
  hand-edited link harmless: there is no field in which a price can be named, so editing one
  selects a different catalog entry at its own real price. The parameters stay **plain and
  readable** — they are a shareable product link that lands in support tickets and logs, and
  base64 would spend that legibility to buy no integrity, since anything a client can encode it
  can re-encode. Payment is taken **in the page on provider-hosted frames** — the app never sees
  a card number — with the provider's branded button beside them. **The port did not change:**
  `Checkout` already returned a `reference` next to `approval_url` and the route already handed
  both to the browser; what was missing was a surface that used them, so the spec makes that
  dual-route guarantee normative instead. Card fields cover **one-time** purchases — the
  provider's card component creates orders, not subscriptions — and the branded control covers
  every shape including recurring, so card fields are never offered where they would fail. It
  introduces **`libs/ui-billing`** and the `OrderSummary` that renders a plan or an editable
  on-demand quantity, so the page keeps one responsibility; #52 then moves the plan **card** in
  beside it. **Zero LLM spend**; no new stored personal data; the product does not become a
  processor of payment data.

- `billing-components-lib` (#52): #50 shipped **two renderers over one catalog** and said so — its
  `design.md` decision 8 accepted duplicated markup because the app renders React and the
  commercial page renders a build-time HTML string. That was defensible when a marketing card was
  a name, a price, and a bullet list. It is not now: the card carries a per-month rate **and** the
  billed amount, a derived saving, a retired-plan filter, and an acknowledgment of the terms the
  static page cannot switch to — every one of them written twice, styled twice, and asserted
  twice. This is the failure #26 was created to fix, reintroduced one layer below where #26 was
  looking: #26 unified the **data** and left the **markup** duplicated, and the markup is now
  where the pricing rules live. A shared library owns the card; both surfaces render it. The
  commercial page renders it **at build time** with `renderToStaticMarkup` — deliberately **not**
  RSC and **not** a framework migration, because RSC exists to draw a server/client boundary in a
  running app and this page has neither a server nor a request. It keeps shipping **no framework
  runtime**, held by a test rather than by discipline. The call to action is a **slot**: the app
  passes a control that starts a checkout, and the static entry point accepts no action at all and
  builds its own link — so "the commercial page starts no checkout" becomes a fact about a type
  signature rather than a rule someone has to remember. A new `scope:ui` tag lets the library
  reach `libs/core` and the tokens while **`scope:design` stays exactly as strict as it is**.
  **Zero LLM spend**; no schema, endpoint, or stored-document shape moves; no PII; prices, terms,
  allowances, and the meter are all untouched — this is a move, not a redesign.

## Phase 8 — The editor's placement

| #   | Change                 | Capabilities                  | Status |
| --- | ---------------------- | ----------------------------- | ------ |
| 53  | `editor-floating-rail` | (modifies `template-editing`) | ⬜     |

- `editor-floating-rail`: #48 got the rail's **content** right — two tabs, the tab follows the
  selection, changing tab never moves the document — and left its **placement** where #47 found it:
  a full-height slab welded to the left edge, flush against the sidebar. Three things are wrong with
  that. The **left edge is where the eye returns on every line**, so a control column there competes
  for the one position the reader keeps coming back to, and the resume becomes the second thing on a
  screen that exists to show it. Two flush panes read as **three vertical bands of grey** before
  they read as a document. And **save and export have nowhere to be**: `template-editing` still
  requires them "in the surrounding shell's own bar", a bar the shell no longer draws, so they sit
  in a floating dock in exactly the corner a right-hand rail wants. The rail moves to the
  **trailing side** and becomes a **soft, inset, elevated panel** carrying the document's actions at
  its head. Two distinctions are held by requirement rather than by memory: the panel **does not
  move** — not when the document scrolls, not when the tab changes, not when its own content grows —
  **and its contents stay reachable**, because "never scrolls" taken literally deletes every control
  below the fold, which is the clipping bug #48 fixed from the other direction. **Markup order
  follows visual order** (never CSS `order`), and because that puts hundreds of editable fields
  between a keyboard and the controls, the panel must be reachable **without traversing the
  document** — shipped in the same change as the reorder, not after it. Deliberately **not** copied
  from the reference: a **Print** control (the page-accurate PDF _is_ the print path — two controls
  for one action) and **Email** (no such feature, and advertising one is already forbidden).
  **Zero LLM spend**; no schema, endpoint, or stored-document shape moves; no PII.

## Phase 9 — The preview

| #   | Change                    | Capabilities                | Status |
| --- | ------------------------- | --------------------------- | ------ |
| 54  | `resume-preview-redesign` | (modifies `resume-library`) | ⬜     |

- `resume-preview-redesign`: the saved-resume page is where a candidate first sees what the product
  built for them, and it is now the least considered surface in the app — a bare `<h1>` and a loose
  link over an unframed document, on a shell that has been rounded and lifted around it. Worse, it
  **shows the score and hides the receipts**: the writer records `changes[]` (what it changed, and
  against which requirement) and `still_missing[]` (what it refused to fabricate), the page already
  receives both, and it renders neither. A candidate is told their match went 54% → 72% and shown
  nothing that moved it, by a product whose whole claim is that it never asks to be taken on trust.
  This gives the page a header card carrying identity, status and its actions; frames the document
  as a page; and adds a fixed side column holding the score **and** the evidence beside it.
  The reference's `KEYWORDS 28 / 34` tile keeps its shape and loses its label: `job.keywords` is
  capped at eight before it reaches a client, so `n / 8` would print a denominator meaning "how many
  we show you", and matching keyword text to invent one has "Go" matching "Google". The tile shows
  **requirements evidenced / total** instead, derived on read from the audit the run already stored
  by the same rule that derives the score. Three fields are added to the run view — the last-changed
  time, coverage, and the posting summary on a FINISHED run, which the API had been sending only
  alongside a waiting interview, so this page could never name the job it was tailored for.
  **Zero LLM spend**; no stored shape moves; the additions are a timestamp, two counts and a
  description of the posting — no new PII.

## Phase 10 — Two themes, one product

| #   | Change             | Capabilities               | Status |
| --- | ------------------ | -------------------------- | ------ |
| 55  | `dark-mode-tokens` | (modifies `design-system`) | ⬜     |

- `dark-mode-tokens`: the reskin (#48, #52, #53 and the untracked work around them) built its cards
  out of hand-picked **light** `oklch()` values written straight into component stylesheets — 45 of
  them across seven files. Dark mode overrides tokens, and these were not tokens, so a dark screen
  painted the theme's light text onto those light cards: the score panel, the improvements list and
  the signed-in identity row all went unreadable at once. `design-system` already required "every
  token used by the surfaces has a dark value"; the reskin stepped around the sentence by making
  surfaces out of things that were not tokens. This promotes them — the ground a document rests on,
  the tinted panel family, the readable ink on a tinted surface, the success pairing, the panel ring
  — and adds the check that was missing: **a token whose light value is pale and which dark does not
  answer fails the build.** The resume's own paper stays white in both themes; it is a document.
  **Zero LLM spend**; no schema, endpoint or stored shape moves; no PII — this change is colour.

## Phase 11 — The document a candidate can finish

| #   | Change                        | Capabilities                                                        | Status |
| --- | ----------------------------- | ------------------------------------------------------------------- | ------ |
| 56  | `editor-structural-authoring` | (modifies `template-editing`, `domain-model`, `template-rendering`) | 🔨     |
| 57  | `document-collections`        | (modifies `template-editing`, `domain-model`, `template-rendering`) | 🔨     |

- `editor-structural-authoring`: #29 locked the document and was right to. The overlay is a list of
  `{path, value}` pairs, `presentationEdits` discards any path that is not already a field of the
  writer's resume, and `template-editing` says it in product terms — a candidate may not add a job,
  a school or a section, because "those are claims about their history, which the product grounds
  through the interview rather than through free typing". That rule stops the **product** inventing
  history and should keep doing so. Applied to the **candidate** it says something else: that a
  person may not state a true fact about their own life because the pipeline did not think to ask.
  The interview is bounded to the gaps between one resume and one posting, so everything outside
  that frame has no route onto the page at all — a missed role, the volunteering section their old
  resume had. This gives the overlay three structural operations beside its replacements (append an
  entry, declare a custom section, drop an addition of its own), each carrying **stored authorship**
  rather than authorship inferred from shape: the guarantee was never "the resume contains only what
  the interview grounded", it was "the writer never states what it cannot ground", and a marked
  section keeps that checkable while an unmarked one makes writer output and free text
  indistinguishable to the attribution surface and the audit. Removal is **asymmetric** — the
  candidate may drop what the candidate added, never what the writer produced, because the score and
  the requirement audit are derived against that content. Craft.js is leveraged as the editing
  surface it already is and **not** turned into the page builder it ships as: the three affordances
  are named rail actions, no node becomes a canvas, no drag connector is added, and #29's three
  structural lock assertions keep passing unamended. `ResumeObject` gains `custom_sections`,
  defaulted empty so nothing migrates, and the **writer's output schema does not** — a section the
  pipeline cannot express is a section it cannot invent. Separately and cheaply, a text field gains
  a domain-validated `http`/`https` link, rendered as an anchor: PDF export is `window.print()`, and
  browsers emit real clickable annotations for anchors, so "GitHub" reaches an employer as something
  they can follow. **Zero LLM spend**; no port changes; no new collection and no new retention path
  — the additions live in the presentation overlay `pii-retention-deletion` (#28) already deletes.

- `document-collections`: #56 gave the overlay three structural operations and wired them to three
  named rail actions, and the gap between the two loses work. `presentationEdits` stores a
  replacement only where its path addresses the **writer's** resume — an appended entry lives past
  the end of that array, so every field of it is dropped and the entry renders, and exports, as the
  placeholder string `ControlRail` minted it with: a job at an organisation called "Organisation".
  Those placeholders are stored **content**, not guidance, although `EditableText` has carried a
  never-saved `placeholder` prop since #29. Authoring reaches two sections of six; the add/remove
  logic is written once per place it appears (`EditableBulletList` for bullets, `ControlRail` for
  entries, nowhere for skills, certifications or links); and each of the four templates hard-codes
  its own `.map()` over each section, which is why `CustomSections` renders in a neutral layout its
  own comment apologises for. This change makes a **collection** a thing in the domain — a table of
  every repeatable location with its arity, shape, minimum and factory — so that "the summary has no
  add button" falls out of `arity: 'one'` rather than out of a template remembering to omit one. An
  addition finally keeps the text typed into it, folded into the addition rather than addressed by a
  position the base does not have. Entries can be **reordered**, which #56 excluded for a reason
  that does not survive storing the **permutation** instead of rewriting the positions: an ordering
  of slot references (a base index, or an addition's `ref`) applied **after** replacements, so a
  `set` means the same thing before and after a move and no identifier has to be minted for
  anything. Behaviour and presentation separate once and for all — a headless `Collection` owns
  add/remove/hide/move and renders nothing; a template supplies an entry component per shape, is
  handed no mutator, and is asserted unable to reach one — which is also what lets a candidate's own
  section finally render in Harvard's grid or Executive's small caps. Removal stays asymmetric and
  gains its honest second half: writer-produced content is **hidden, not deleted**, so the score and
  the requirement audit keep describing their subject. Dragging is one presentation over the same
  `move` the buttons call; the document is fully authorable from the keyboard without it, and the
  read-only and export paths load none of it. **Zero LLM spend change**; no port, endpoint, collection or retention path
  moves — the additions live in the overlay #28 already deletes.

## Capability & adapter ownership (overlap reconciliation)

Ports live once in `libs/core` (`domain-ports`, #2). Each adapter and shared helper has a
single owning change so features never overlap:

| Port / helper                                               | Owner (change #)               | Consumers                                                                                                     |
| ----------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `GUIDE` digest + `KnowledgeBase` rules                      | `resume-knowledge-base` (3)    | `agent-pipeline` (5), `web-tailoring-flow` (10), `cover-letter-generation` (18), templates (29)               |
| `LlmPort` → Anthropic adapter + model-routing config        | `runs-api` (6)                 | injects into `agent-pipeline` (5), reused by `cover-letter-generation` (18)                                   |
| model tiers (`writerModel`/`analystModel`)                  | `agent-pipeline` (5)           | resolved by `runs-api` (6)                                                                                    |
| `deriveQuestions(gap_report)` helper (no LLM)               | `agent-pipeline` (5)           | `runs-api` (6) builds the batched form                                                                        |
| Firebase Admin init + emulators                             | `firebase-platform` (4)        | all server adapters                                                                                           |
| `RunStore` → Firestore adapter (`+ listByOwner`)            | `runs-api` (6)                 | `listByOwner` added by `web-resume-workspace` (17)                                                            |
| `ResumeFileStore` → Cloud Storage adapter                   | `resume-ingestion` (9)         | render/export (38, 39)                                                                                        |
| `libs/resume-templates` (documents, CSS, paginator)         | `resume-pdf-export` (38)       | `apps/web` and `apps/render` render from one source; geometry defined by `editor-performance` (34)            |
| `DocumentRenderer` → Cloud Run headless-Chromium            | `resume-pdf-export` (38)       | port in `libs/core`; called by `apps/api`; artifacts' deletion added to (28)                                  |
| `CoverLetterStore` → Firestore adapter                      | `cover-letter-generation` (18) | port in `libs/core`; retention added to (28)                                                                  |
| `libs/ui-billing` (priced-selection components)             | `checkout-page` (51)           | removed by `web-dead-code-cleanup` (132): `OrderSummary` lives in `apps/web` checkout; #52 must be rescoped   |
| `design-system` tokens (`libs/ui-tokens`) + primitives      | `web-design-system` (14)       | `web-auth-experience` (15), `web-app-shell` (16), `web-resume-workspace` (17), `cover-letter-generation` (18) |
| `UsageMeter` → Firestore counters + credit balance          | `usage-metering-billing` (8)   | call sites in `runs-api` (6) and `cover-letter-generation` (18); credit fallback added by (25)                |
| `PaymentPort` → PayPal adapter + plan-id mapping            | `payments-checkout` (25)       | account settings (16/21); the mapping is config, never catalog data                                           |
| `SubscriptionStore` / `PurchaseStore` → Firestore           | `payments-checkout` (25)       | read by the meter (8) for the enforced plan; deletion added to (28)                                           |
| `CareerProfileStore` → Firestore `career_profiles`          | `career-profile-core` (39)     | written by (40), (41), (43); read for grounding by (42); deletion added to (28)                               |
| `resumeToText` (pure, over `ResumeObject`)                  | `career-profile-core` (39)     | moved from `apps/web`; used by the review copy path and by (42)'s grounding text                              |
| `PendingMergeStore` → Firestore, TTL from the start         | `profile-ingestion` (41)       | port in `libs/core`; called by `apps/api`; deletion added to (28)                                             |
| `profile_structurer` / `profile_merger` nodes               | `profile-ingestion` (41)       | routing reused from (6); the merger's output vocabulary is identifiers, never prose                           |
| `DATA_INVENTORY` / `PROCESSORS` (retention source of truth) | `pii-retention-deletion` (28)  | tested against the API adapters, `firestore.indexes.json` and the privacy policy                              |
| `IdentityDirectory` → Firebase Auth Admin                   | `pii-retention-deletion` (28)  | account deletion only (suspend, remove)                                                                       |
| `DeletionLedger` → Firestore `account_deletions`            | `pii-retention-deletion` (28)  | `DELETE /me` and `accountDeletionSweep`                                                                       |
| `FinancialRecordHold` → Firestore (legal-hold TTL)          | `pii-retention-deletion` (28)  | stamps `subscriptions`, `purchases`, `payment_events` at deletion                                             |
| `roleKey` + answer attribution / placement check            | `answer-attribution` (42)      | captured by the interview (42), enforced on the writer (5), read by the merge path (41) and evidence (44)     |
| `ApplicationStore` → Firestore `applications` + `activity`  | `job-applications-core` (122)  | links added by (125); cascades from (126), (127); read by (128)                                               |
| `applyStageChange` (pure stage rule)                        | `job-applications-core` (122)  | every stage move: board (124), Mark as applied (125), close-out suggestion (127)                              |
| `InterviewRoundStore` → Firestore `interview_rounds`        | `interview-schedule` (126)     | schedule read; suggestions (127); feed (129)                                                                  |
| `zonedWallTimeToInstant` / `toIcs` (pure, `libs/core`)      | `interview-schedule` (126)     | reminders (127), feed (129)                                                                                   |
| `ReminderStore` → `reminders`; `deriveSuggestions`          | `application-reminders` (127)  | Up next, sidebar count, calendar                                                                              |
| `deriveInsights` (pure, `libs/core`)                        | `job-search-insights` (128)    | `GET /insights`                                                                                               |
| `CalendarFeedStore` → Firestore `calendar_feeds`            | `calendar-feed` (129)          | the public feed route only                                                                                    |
| `ApiKeyStore` → Firestore `api_keys` (HMAC + pepper)        | `developer-api-v1` (130)       | the `/v1` authenticator; key routes on the session door                                                       |
| `IdempotencyStore` → Firestore `idempotency_keys` (TTL)     | `developer-api-v1` (130)       | every `/v1` `POST`                                                                                            |

## Phase 12 — The front page, sold

| #   | Change                    | Capabilities                | Status |
| --- | ------------------------- | --------------------------- | ------ |
| 58  | `marketing-page-redesign` | (modifies `marketing-site`) | ⬜     |

- `marketing-page-redesign`: #23 built the front door correctly and it does not sell. The page opens
  with a mechanism and a comparison slider, then names the visitor's problem _below_ the pitch — so it
  answers a question it never asked. Its middle is three paragraphs in three hairline boxes: the
  requirement split, the interview and the audit are described where the audit block already proves
  they can be _shown_. It looks like an admin screen while the app it sells was reskinned twice
  (#19, #48), and it downloads Source Serif 4 in four optical-size axes to render a page whose
  stylesheet sets `--font-serif` nowhere. This re-orders the page into the order a visitor forms an
  argument in — problem, proof, capabilities, three demonstrated features, mechanism, price,
  objections, close — moves the comparison slider under the problem where it is evidence rather than
  assertion, and adds three static illustrations of the product's distinctive moments. The visual
  system is retuned to the menudoapp.com reference: Poppins, a white ground, a near-black primary
  action, large radii, soft tinted panels, and a green _grounded_ signal beside the amber
  _still missing_ — which frees the violet accent to mean the product's voice instead of meaning
  "button". Poppins is set in the **marketing stylesheet only**; `libs/ui-tokens` is untouched and
  `apps/web` keeps Plus Jakarta Sans, because `design-system` is owned by (#14/#19/#55) and a landing
  page must not reskin the application as a side effect. **Zero LLM spend**; no schema, endpoint or
  stored shape moves; **no PII** — the surface holds no session, gains no form, and the illustrations
  are invented copy, never a candidate's resume.

## Phase 13 — The legal front door

| #   | Change                  | Capabilities                | Status |
| --- | ----------------------- | --------------------------- | ------ |
| 59  | `marketing-legal-pages` | (modifies `marketing-site`) | ⬜     |

- `marketing-legal-pages`: the commercial site has one page, and a product that takes a person's
  resume, their employment history and their answers about it — and charges for the result — cannot
  ship a front door with no privacy policy and no terms. The FAQ answers "what happens to my
  resume" in two sentences, which is right for a FAQ and nowhere near enough for the thing it
  describes; nothing on the site names the **model provider** that receives resume text and
  interview answers in order to produce the rewrite, which is the single most material disclosure
  this product owes anybody. Adds `/privacy` and `/terms` as static pages on the same build and the
  same stylesheet, a Legal column in the footer, and both URLs in the sitemap. The policy is written
  to describe **present** behaviour: `pii-retention-deletion` (#28) is not applied, so it states
  that there is no automated retention window and no self-serve delete control and gives the address
  that does work — landing #28 then amends this page, rather than the policy having quietly
  misdescribed the product until it did. The observability boundary is described exactly as (#24)
  enforces it: no payloads, no free-text attributes, the account uid as the only identifier that
  leaves the runtime. The terms state the grounding guarantee where it binds rather than only where
  it sells, and state plainly that the product promises no interview, offer or hiring outcome.
  **Zero LLM spend**; no schema, endpoint or stored shape moves; **no PII** — both pages are static,
  session-free and formless, and the site now merely _describes_ the data the application handles.

## Phase 14 — Distribution

| #   | Change                     | Capabilities                | Status |
| --- | -------------------------- | --------------------------- | ------ |
| 60  | `marketing-affiliate-page` | (modifies `marketing-site`) | ⬜     |

- `marketing-affiliate-page`: the product has no distribution channel other than whoever finds the
  front page, and the cheapest one available to it is an affiliate programme — career coaches,
  bootcamps, CV writers and job-search newsletters already have exactly this audience. They will
  only carry it if the terms are written down somewhere they can read first, and there was nowhere.
  Adds `/affiliates`, a nav entry on every page, and a footer link. The terms: a **60-day
  attribution window**, **20% of everything a referral pays for as long as they keep paying** when
  they subscribe inside it, **5%** when they subscribe after it closes. The worked example is
  **generated from `PLANS`** rather than typed — the pricing grid already derives every figure it
  shows, and an affiliate page that hardcodes an amount is a second source for the same money in
  front of the one audience that will do the arithmetic. The page also states what is true rather
  than what sells: **billing is not switched on**, so nothing accrues yet; there is no partner
  dashboard, no self-serve link generator and no real-time reporting, because none of it exists.
  **No affiliate system is built here** — no tracking, no cookie, no referral parameter, no partner
  accounts, no payouts. That is a separate change against the application and needs its own
  capability. **Zero LLM spend**; no schema, endpoint or stored shape moves; **no PII** — the page
  is static and formless, and applications arrive as email to a mailbox outside this system.

## Phase 15 — Two languages

| #   | Change                     | Capabilities                | Status |
| --- | -------------------------- | --------------------------- | ------ |
| 61  | `marketing-spanish-locale` | (modifies `marketing-site`) | ⬜     |

- `marketing-spanish-locale`: the commercial site was English only, and a candidate who has to read
  the pitch in a second language to decide whether a product understands job-hunting has already
  been told who it was built for. Adds four Spanish pages under `/es/` with **translated slugs**
  (`/es/privacidad`, `/es/terminos`, `/es/afiliados`), a masthead toggle that switches to the **same
  page** in the other language, and a full hreflang cluster — self-referencing canonical, reciprocal
  `en`/`es` alternates on both sides, `x-default` on English, localised `og:locale` and
  `inLanguage` in the structured data. Every URL comes from **one table** used by the canonical, the
  alternates, the toggle and the sitemap alike; three hand-maintained copies of a URL map is how a
  site ends up with an hreflang pointing at a 404. The renderers are **parameterised by locale, not
  duplicated**: a duplicated renderer drifts silently, because nobody proof-reads the page they do
  not speak, and the pricing grid alone carries the term tabs, the savings line and the rollup. The
  half-translated page is the specific risk the tests are aimed at — prose gets translated because
  somebody reads it, the strings buried inside a control do not. **No language detection and no
  redirect**: auto-redirecting on `Accept-Language` is the most common way an international site
  becomes uncrawlable, and it is wrong for the many people who prefer technical material in English.
  **Zero LLM spend** — the Spanish is written into the repo, not generated; no schema, endpoint or
  stored shape moves; **no PII**.

## Phase 16 — Production grade

| #   | Change                           | Capabilities                | Status |
| --- | -------------------------------- | --------------------------- | ------ |
| 62  | `marketing-production-hardening` | (modifies `marketing-site`) | ⬜     |

- `marketing-production-hardening`: the site was correct and not production-grade. The typeface came
  from **Google Fonts** — two extra DNS+TLS connections and a stylesheet round trip on the critical
  path before a word could paint, on every page, in both languages, and it made the privacy page's
  third-party claim untrue. Nothing had a **social image**, so every share rendered a blank card, for
  a product whose distribution plan is newsletters posting links. The legal and affiliate pages had
  **no Open Graph tags at all**. Firebase served **no headers**: no caching, so the CDN revalidated
  hashed assets that can never change, and no security headers on a site that is the perfect
  candidate for `default-src 'none'` because it runs no script. And `/privacy` and `/privacy/` were
  two URLs for one page. This self-hosts Poppins (latin + latin-ext only, 64 KB, devanagari dropped)
  with the two above-the-fold faces preloaded `crossorigin` — without it the browser fetches each
  twice; ships a 1200×630 card per language rendered from the site's own type, referenced
  **absolutely** because crawlers drop relative ones; emits the social set from the hreflang renderer
  so a new page cannot be added without it; sets immutable caching on fingerprinted assets and
  `must-revalidate` on HTML, which is the one thing that must revalidate because it carries those
  fingerprints; adds `trailingSlash: false` and a `noindex` 404. The privacy pages are corrected in
  both languages — there is now **no third-party request at all** — with a test asserting no page
  links an external origin, so the claim and the code cannot drift apart again. **Zero LLM spend**;
  no schema or stored shape moves; **PII reduced** — the only third party that learned a visitor's IP
  on page load is gone, and the CSP forbids reintroducing one.

## Phase 17 — Publishing the rulebook

| #   | Change                       | Capabilities                | Status |
| --- | ---------------------------- | --------------------------- | ------ |
| 63  | `marketing-rulebook-blog`    | (modifies `marketing-site`) | ⬜     |
| 64  | `marketing-article-diagrams` | (modifies `marketing-site`) | ⬜     |
| 65  | `marketing-template-gallery` | (modifies `marketing-site`) | ⬜     |

- `marketing-rulebook-blog`: the site had one commercial page and no reason for anyone to arrive at
  it, while the product already owned the best answer to the questions its audience searches for.
  `libs/core/knowledge-base.ts` holds **18 rules across seven dimensions, each with a documented
  rationale**, and it is the file `build-guide.ts` renders into the `GUIDE` injected into every agent
  call. It had never been published. This publishes it as seven articles — one per dimension — in
  both languages, under `/blog` and `/es/blog` with translated slugs. The articles are **generated
  from `KNOWLEDGE_BASE`, not written**: each renders its dimension's rules **verbatim**, with the
  rulebook's own rationale, because a paraphrase is a second copy that drifts the moment either side
  is edited. Two tests bind it in both directions — every published statement must exist in the
  rulebook, and every rule must be published — so a rule added to `libs/core` appears on the next
  build and one deleted disappears. The Spanish renderings are keyed by **rule id**, so a new rule
  fails a test for the missing translation instead of silently shifting every Spanish rule onto the
  wrong English one. The only authored part is each article's closing paragraph on what the product
  does about that dimension. Structured data is versioned by the **rulebook's** version, not a build
  timestamp: a date that moved every deploy would claim an update that never happened. **Zero LLM
  spend**; `libs/core` is read and not modified; **no PII** — sixteen more static, formless pages.

- `marketing-article-diagrams`: the articles were seven walls of type. Each one explains a
  _mechanism_ — how a parser loses a two-column layout, what a six-second scan actually lands on,
  where a keyword travels from — and a mechanism is the one thing prose is worst at and a diagram
  is best at. Each article gains **one small figure that animates what it describes**, built the
  way the home page's mocks already are: ordinary markup on the same design tokens, reflowable,
  `role="img"` carrying the meaning as its accessible name — never a screenshot, which goes stale
  in silence and reads to a screen reader as nothing. The deployed CSP settles the technique
  before taste does: `script-src` is a single hash and `style-src` is `'self'`, so there is no
  animation library and no inline style, and the motion lives in `site.css` behind the same
  `prefers-reduced-motion` guard the three existing blocks use — a reader who asked for stillness
  gets the diagram without the movement, not a diagram that vanishes. **Zero LLM spend**; no
  schema or stored shape moves; **no PII** — the figures are drawn from the rulebook's own
  dimensions, and the site still ships no images.

- `marketing-template-gallery`: the product ships four resume templates and the commercial page
  never showed one — a visitor was asked to believe the output was good without being shown a line
  of it. This puts every catalog template on the home page as a **filled resume**: four invented
  candidates in four careers, both languages, each with a `Select Template` action opening the app
  at `?template=<id>` — the parameter the editor **already** reads, so nothing on the app side
  moves. Two constraints settled the technique before preference did. A carousel library is a
  second `<script>`, which the CSP refuses and `render.spec.ts` fails, so the row is native CSS
  scroll-snap — which also gets momentum, touch and keyboard scrolling for free and cannot break
  when a script fails to load. And the previews are **marketing-owned markup, not the real
  renderers**: those are React plus Craft.js, and their own test records that `renderToStaticMarkup`
  "renders an empty resume" without throwing, so a build that server-rendered them would ship four
  blank pages and pass every check. Hover blur is scoped to `@media (hover: hover)`, so a touch
  visitor never meets an obscured panel with an invisible button. The catalog is asserted **both
  ways** — a template added to `libs/core` fails the marketing build rather than quietly not
  existing on the site. SEO is a requirement here rather than a hope: crawlable on-topic prose is
  the gain, bought under explicit budgets — no layout shift, no new LCP candidate, no horizontal
  page scroll, ≤ 6 KB gzipped — and with **no structured data describing an invented person**,
  because telling a search engine that four fabricated candidates are real is the opposite of the
  goal. **Zero LLM spend**; `libs/core` read, not modified; **no PII** — every candidate is
  invented, on the same basis as the existing mocks.

## Phase 18 — The library shows the work

| #   | Change                      | Capabilities                            | Status |
| --- | --------------------------- | --------------------------------------- | ------ |
| 66  | `library-template-previews` | (modifies `runs-api`, `resume-library`) | ⬜     |

- `library-template-previews`: the Resumes list drew four grey bars on every card — a stand-in for
  a rasterized thumbnail that needed a render service (#21) nobody built. Meanwhile the app grew
  four visibly different templates and already drew a **miniature per template** for the chooser
  (`TEMPLATE_THUMBS`), and the landing page started showing filled resume panels to logged-out
  visitors. The one missing piece is that a summary never said which template its resume uses. This
  adds `template_id` to the `GET /runs` summary — **one four-value enum, no resume text**, the same
  argument that admitted the match score — and points each card at the miniature the chooser
  already draws, so a card and the chooser cannot disagree. A resume with no chosen template shows
  the **default's** miniature rather than a blank frame, which is also what a newer client sees
  against an older server. The cards come down a step — a 15rem grid track and a tighter inset,
  with the type left alone. The **whole card** opens the resume, replacing the `Open` button in its
  corner: the card already lifted on hover and carried `cursor: pointer`, so it looked pressable
  everywhere and worked in one small rectangle. `Continue` goes with it — a `<Link>` inside a
  `<Link>` is invalid markup — while the routing is untouched, so an unfinished interview still
  targets the interview rather than an empty document. **Zero LLM spend**; **PII unchanged
  and no retention or delete impact** — the field is a projection of `presentation.template_id`,
  already stored on the run and already deleted with it. The rejected alternative, rendering the
  candidate's real document into the list, is exactly what would have had one.

## Phase 19 — The editor gets the width

| #   | Change                      | Capabilities           | Status |
| --- | --------------------------- | ---------------------- | ------ |
| 67  | `editor-claims-the-sidebar` | (modifies `app-shell`) | ⬜     |

- `editor-claims-the-sidebar`: the editor is the one screen short of width — a resume at real size
  beside a control rail, with 268px of sidebar in front of it — so a candidate's first act on
  arriving was to collapse the sidebar by hand, every time, and their last act on leaving was to
  forget to put it back. A screen can now **claim** the width while it is open. The claim is
  deliberately NOT a remembered "state before the editor": the candidate's choice is never
  overwritten, the sidebar shows `chosen || claimed`, and releasing evaluates back to `chosen`. So
  "put it back only if it was open" is not a branch, there is no saved value for an unexpected exit
  to miss, and a session that ends inside the editor leaves storage holding exactly what they
  chose. Claimed on the DOCUMENT being ready rather than the route being entered, so a run that
  turns out to have nothing to edit does not move the shell on its way to saying so. The toggle
  negates what is on SCREEN and ends the claim, so expanding inside the editor works and sticks.
  The setter lives in a second context whose identity never changes — the editor claims the width
  without subscribing to it, which is the re-render `TemplateEditor`'s memo cannot afford. The
  sidebar moves FIRST and the document re-fits after: nothing was telling the editor its width had
  changed, and telling it immediately would have grown the page into a column still shrinking, so
  the menu hides first and the new room is announced two seconds later — one wait, which outlasts
  the sidebar's own 200ms transition many times over and so both keeps anything from measuring a
  column still changing size and leaves a beat between the two movements. Announced as a `resize`, which the fit
  and the paginator already listen for, rather than as a prop threaded across a boundary
  `scope:templates` must not cross.
  **Zero LLM spend**; **no PII**; nothing new persisted — a claim is the one part of this flag that
  is deliberately not stored.

## Phase 20 — One link, every template

| #   | Change              | Capabilities                                        | Status |
| --- | ------------------- | --------------------------------------------------- | ------ |
| 68  | `shared-link-field` | (modifies `template-editing`, `template-rendering`) | ⬜     |

- `shared-link-field`: links were the one field each template solved differently, and three of the
  four solved it by leaving it out. Harvard rendered a `Collection` inline in the contact line with
  `label ?? url`; Cobalt, Executive and Meridian rendered a bare `.map()` of the URL as the visible
  text behind `{links.length > 0 && …}` — **no collection, so no way to add a link at all**, and a
  resume moved between templates lost its labels. One shared `LinkField` now owns what a link is —
  the text shown and the address behind it — while where it SITS stays the template's decision. The
  address is edited in a **popover on the field**, replacing reading a URL out of the rail while
  looking at its label on the page, and it writes the `links[]` entry rather than a text format,
  because an entry IS the address for that field. The second defect is the one that was hardest to
  see: Harvard's add control sat IN the contact paragraph, so the editor's header line was longer
  than the file's. `collection.css` had argued an in-flow add is safe because "a template omits a
  section it has no data for, so there is no line below it to push" — sound for a section, false
  inside a line — so a link's chrome now meets the same contract `SpaceHandle` and `EntryOverlay`
  already do, and the invariant is asserted per template: the editing DOM and the reading DOM
  differ only by elements that take no space. **Zero LLM spend**; **no PII** — `links[]` already
  carries both fields, so nothing new is stored and the export is unchanged by construction.

## Phase 21 — The editor stops being a page builder

| #   | Change           | Capabilities                  | Status |
| --- | ---------------- | ----------------------------- | ------ |
| 69  | `retire-craftjs` | (modifies `template-editing`) | ⬜     |

- `retire-craftjs`: Craft.js is a page-builder library and this editor is deliberately the opposite
  of one — the design that introduced it said its job was "to take what Craft.js gives (node tree,
  per-node props, selection state, serialization) and refuse what it also gives (drag, drop, layout
  manipulation, style props)". The fence is now larger than what it fences. Across 22 files the
  whole consumed surface is `connect`, `events.selected`, `setProp`, `options.enabled` and
  `state.nodes`: no canvas, no drag, no drop, no `serialize()`, no history. Reordering is
  `@dnd-kit`; persistence is a domain overlay Craft never touches. Against that we carry
  `LOCKED_RULES`, the `nodes.spec` assertions that no node is a canvas and no drag connector is
  called, and ~1MB of dependency that pulls all of lodash. And it leaks: **props frozen at mount**
  is why a link's address updated its field and left the document pointing at the old URL, and why
  presentation has to travel by context; **opaque node ids** are why `LinkField` scans the node map
  for the path it already knows. A **field registry keyed by the resume's own paths** replaces the
  tree — the path was always the identity and the node id a layer in front of it. Unusually
  low-risk for a framework removal, because the two things that normally make one hard are already
  independent by earlier decisions: the overlay is domain-shaped and never held Craft's tree, and
  `PlainTextField`, which does the actual editing, has no Craft import. `presentationEdits` does not
  move, so **stored documents are byte-identical** — that is the one invariant, and the gate between
  every step of the swap. The design-is-unreachable guarantee gets _stronger_: from "every node
  refuses to be dragged", which is configuration, to "there is no capability to move anything",
  which is structure. **Zero LLM spend**; **no PII**; no stored shape, API or export change.

## Phase 22 — A document you can tell apart

| #   | Change                      | Capabilities                            | Status |
| --- | --------------------------- | --------------------------------------- | ------ |
| 70  | `library-document-identity` | (modifies `resume-library`, `runs-api`) | ✅     |

- `library-document-identity`: the blank page shipped without a change, and the library still
  describes a section that "lists the user's saved **tailored** resumes". Two kinds of document are
  drawn as one kind of card, and one of them has no name: `RunSummary` carries none and the menu
  offers no rename, so every from-scratch resume is titled `Untitled resume` **permanently** — make
  three and the grid shows three identical cards between twenty named after the jobs they were
  written for. They are also unfindable, because `?q=` matches `target_role`, the one field they do
  not have. `origin` has recorded which kind a document is since `896c4a2` and no card reads it
  aloud. A `name` joins the record — optional, candidate-authored, **overriding** a derived
  title rather than replacing one, so no run is backfilled and no older client changes what it
  shows. A card states its origin instead of implying it by a missing score. Origin and status
  become **two** filters rather than one, because "in progress" and "from scratch" are separately
  true, and both live in the URL beside the `q` that already did. **Zero LLM spend** — naming is
  typing. The listing carries its **first free-text field**, which is the one real cost: bounded in
  length, deleted with the document, and never a span attribute.

## Phase 23 — The job it was written for

| #   | Change                | Capabilities                            | Status |
| --- | --------------------- | --------------------------------------- | ------ |
| 71  | `preview-job-posting` | (modifies `runs-api`, `resume-library`) | ⬜     |

- `preview-job-posting`: the preview names the posting and will not show it. `RunView.job` is a
  **summary** — title, company, seniority, eight keywords capped for display — so the one screen
  whose subject is "here is the resume we optimized for that job" reduces the job to a line of
  provenance, while the posting itself sits on the run record as `job_text` and has never left the
  server. A candidate holding eleven tailored resumes cannot check what any of them was written
  against, and the posting they applied to may already be gone from the job board. The run also
  knows more than it says: `requirementCoverage` computes which requirements the resume now
  evidences to print "24 / 31", then discards the per-requirement detail — the candidate is told
  how many are covered and never which. A new owner-scoped `GET /runs/:id/job` returns the posting
  **verbatim** plus its requirements, each carrying its outcome; **its own endpoint**, because a
  posting is thousands of words and every preview, editor and interview load would otherwise carry
  it. The preview opens it from an **icon-only** control (present even while a run awaits answers,
  where the header offers nothing today) into a **modal, not a page** — opening the posting is
  reference, and a route would unmount the document and return the reader to the top of it — whose
  open state lives in the **URL**, so Back closes it and the view can be linked. The text is
  re-flowed into paragraphs and bullets and the analyst's keywords are **marked in place** with
  each requirement's outcome; matching is boundary-checked by hand (`\b` breaks on `C++`, `.NET`,
  `CI/CD`) and **nothing counts the marks** — the standing refusal to print a keyword figure
  because "Go" matches "Google" is respected, not quietly reversed. `requirementCoverage` is
  re-expressed over the new per-requirement rule, so the count beside the score and the marks on
  the posting cannot drift apart. **Zero LLM spend**; nothing new is stored and no retention
  changes — the posting is third-party free text the candidate pasted, so the read is owner-scoped
  and no part of it ever reaches a span.

## Phase 24 — Bring the resume you already have

| #   | Change                   | Capabilities                            | Status |
| --- | ------------------------ | --------------------------------------- | ------ |
| 72  | `import-resume-document` | (modifies `runs-api`, `resume-library`) | ⬜     |

- `import-resume-document`: the blank page is the only way into the editor, and it starts by asking
  the candidate to type a resume they already have — the single largest piece of work the product
  asks of a new user, demanded before they have seen it do anything. The machinery to avoid it is
  **already built and already tested for another screen**: `POST /intake/resume` takes a PDF, stores
  it owner-scoped and extracts its text (including the hyperlinks a PDF's text content does not
  carry), and `profile_structurer` turns that text into a `ResumeObject` on the cheap extractor
  tier under a prompt that forbids rewriting. `/global-resume` uses both; the documents screen uses
  neither. A **second tile** beside the blank page — two starting points are two tiles, not a modal
  asking which, because a control labelled "blank" must not then ask whether blank was meant — and
  `POST /runs/import` composes what exists rather than adding an upload path or a second extractor.
  Metered as a **`source_addition`**: the same work at the same price as folding a document into the
  record, reserved before the model call and released if it fails, and independent of the tailoring
  allowance so imports cannot eat the resumes a plan advertises. The document is **`scratch`**, not
  tailored — written for no posting, so no score, no gap report, no audit — and carries an empty
  `changes` list, because that field describes work a writer did and no writer ran. **One
  extractor-tier call**; **no new kind of PII** — the file is stored where intake already stores it
  and the text sits on the run record exactly as it does for every tailored run, under the same
  delete path. Named non-goals: **DOCX** (needs a parser dependency; refused by name rather than
  silently, the rule `.docx` export already follows) and **populating the career record**, which is
  the real cost — a candidate can hand over their resume and still have an empty record.

## Phase 25 — Dates that read the way a recruiter reads them

| #   | Change              | Capabilities                                  | Status |
| --- | ------------------- | --------------------------------------------- | ------ |
| 73  | `resume-date-order` | (modifies `domain-model`, `template-editing`) | ⬜     |

- `resume-date-order`: the product tells the writer to date a resume correctly and never checked
  that the candidate did. `GUIDE` carries **`reverse-chronological`** ("most recent first within a
  six-second scan") and **`date-format`** ("YYYY-MM, and 'Present'"), and both bind the MODEL only
  — the editor lets a candidate add a role, drag it anywhere and type any date into it, so a
  resume could be exported with 2019 above 2024, or a role that ends before it starts, and the first
  reader to notice was the recruiter doing that scan. A pure check in `libs/core` against the rules
  **already documented** rather than a new opinion, reaching the fields through the PATH they
  already know themselves by — so every template gets it unedited and one added later gets it free.
  **Friendly and non-blocking**: nothing is refused, nothing is auto-corrected, nothing is
  reordered. A genuine overlap, a career break or a deliberate ordering stays exactly as typed,
  because silently rewriting somebody's history is inventing one. Unreadable dates are left alone
  — `Feb 2024` is how the reference resume is written and a half-typed `20` is a candidate
  mid-keystroke. **Zero LLM spend**; **no new PII** — computed in the browser, returning paths and
  an enum, never stored, never sent, never a span attribute. Editor chrome only: the preview and
  the exported PDF are byte-identical.

## Phase 26 — The app speaks the candidate's language

| #   | Change         | Capabilities                                                     | Status |
| --- | -------------- | ---------------------------------------------------------------- | ------ |
| 74  | `web-app-i18n` | `app-localization` (modifies `user-profile`, `user-preferences`) | 🔨     |

- `web-app-i18n`: the marketing site speaks Spanish (#61), and the app it sends people to did not.
  Every string a candidate reads **in the app** is covered — screens, dialogs, errors, accessible
  names, the interview coach, the editor's own controls, plans and checkout — plus core-owned text
  the app shows (plan lines, template descriptions and screener notes, themes, inks, knowledge-base
  tips), looked up by the stable key core already has so core stays English. **Paraglide JS 2**
  compiles JSON catalogs in `apps/web/messages` into typed, tree-shakable message functions — no
  runtime dictionary, no provider, no Babel on the Oxc-only toolchain, and a missing message is a
  type error. Default mode: both languages ship, and switching is **instant, without a reload**.
  Locale: this session's choice, else the device's, else the browser's, else English; the
  account's `locale` (new, optional on `UserProfile`) is adopted once per session. A Language
  section in Settings and a switch on the sign-in page. `libs/ui-billing` takes its words as an
  optional `labels` prop. CI checks catalog parity and core-text parity. **Out of scope:** the
  resume templates (printed words and the editing layer inside them — owned by `template-i18n`,
  #91) and model-written text, which stays English. Ships **English + Spanish**. **Zero LLM spend**; **no PII**.

## Phase 27 — The subscription after checkout

| #   | Change                   | Capabilities                                                                       | Status |
| --- | ------------------------ | ---------------------------------------------------------------------------------- | ------ |
| 75  | `subscription-lifecycle` | `subscription-lifecycle` (modifies `payments`, `usage-metering`, `plan-selection`) | 🚧     |

- `subscription-lifecycle`: payments activated a plan and modelled nothing after it. Renewals were
  ignored, so the period end never advanced, and reconciliation then called the provider on every
  `GET /usage`. Failed payments were ignored, suspension was terminal, order refunds never matched
  their purchase, and a term switch claimed the new term a whole period early. A pure **state
  machine** in `libs/core` (`active → past_due → suspended`, `cancelled`, `ended`) is now the only
  thing that changes a subscription, and it ignores out-of-order and stale-subscription events.
  Entitlement is state **plus time**. Purchases come from **payments**, keyed by the provider's
  payment id, so the return and the notification converge. A term switch is a **scheduled
  revision**: pending until the renewal at the new amount applies it, and undoable before then. The
  meter and the UI share one **availability** rule. The web app holds billing in a query cache,
  refetches on focus, polls while a provider change settles, and surfaces failures and transitions.
  **Zero LLM spend**; **no PII**; no stored-shape migration.

## Phase 28 — Putting a finished application away

| #   | Change             | Capabilities                | Status |
| --- | ------------------ | --------------------------- | ------ |
| 76  | `document-archive` | (modifies `resume-library`) | 🚧     |

- `document-archive`: the library only grew. A finished application could stay in the grid or be
  deleted for good, answers and letters included. A document can now be **archived** from its card
  menu, which hides it and deletes nothing, and **restored** the same way. The filter row gains a
  **more** control with an **Archived** view, held in the address. `PUT /runs/:id/archive` sets or
  clears `archived_at`. **Zero LLM spend**; **no PII**.

## Phase 29 — A library you can scan

| #   | Change            | Capabilities                | Status |
| --- | ----------------- | --------------------------- | ------ |
| 77  | `library-density` | (modifies `resume-library`) | 🚧     |

- `library-density`: the library fit about five documents on a screen, as tall cards that looked
  alike, with the title at the bottom. It gains a **list view** (remembered per device, and the
  default above eight documents), **compact cards** with the miniature cropped to its content and
  no idle "Ready" badge, and **date groups** in both views. Web only. **Zero LLM spend**; **no PII**.

## Phase 30 — Cover letters, filed like documents

| #   | Change                 | Capabilities              | Status |
| --- | ---------------------- | ------------------------- | ------ |
| 78  | `cover-letter-library` | (modifies `cover-letter`) | 🚧     |

- `cover-letter-library`: cover letters were a plain list with no way to archive or delete one. They
  take the documents library's shape (grid or list, date groups, an Archived view) and gain a
  menu to open the resume, archive, restore or delete. The layout pieces are shared by both pages.
  **Zero LLM spend**; deleting reduces PII held.

## Phase 31 — Writing a letter, not filling a form

| #   | Change                  | Capabilities              | Status |
| --- | ----------------------- | ------------------------- | ------ |
| 79  | `cover-letter-composer` | (modifies `cover-letter`) | 🚧     |

- `cover-letter-composer`: the Cover letters page opened with a dropdown form and showed letters as
  cards of paragraphs. It becomes a library led by **New cover letter**, which opens a three-step
  composer: a resume from a minimal list, or a pasted posting; optional notes; then the letter on a
  **US Letter sheet**. **Notes steer and never ground.** A letter from a posting is grounded in the
  **career profile** (job analyst plus writer, metered as one letter). The posting and the notes are
  not stored.

## Phase 32 — One control per container

| #   | Change                 | Capabilities                  | Status |
| --- | ---------------------- | ----------------------------- | ------ |
| 80  | `builder-element-rail` | (modifies `template-editing`) | 🚧     |

- `builder-element-rail`: the builder drew a knob beside every gap and a toolbar above the selected
  entry. Each section and entry now has **one floating vertical rail** beside the sheet, centred on
  it. The rail is faint on hover and solid when selected, and holds the **space** control (drag up
  or down) plus the entry's move, add and remove actions. Rails exist only for the container that is
  hovered, focused or selected. Bullets and inline items keep their compact toolbar. Web only.
  **Zero LLM spend.**

## Phase 33 — Every template, every control

| #   | Change                    | Capabilities                  | Status |
| --- | ------------------------- | ----------------------------- | ------ |
| 81  | `template-editing-parity` | (modifies `template-editing`) | 🚧     |

- `template-editing-parity`: only Harvard had section rails, entry gaps that actually draw,
  editable skills groups and empty contact fields while editing. A shared **template kit** now
  provides all of them to every template, and the templates only place them. A **conformance spec**
  runs over the registry, and a `template-author` agent builds new templates on the kit. At-rest
  layout is unchanged. Web only. **Zero LLM spend.**

## Phase 34 — The letter as a file

| #   | Change                    | Capabilities              | Status |
| --- | ------------------------- | ------------------------- | ------ |
| 82  | `cover-letter-pdf-export` | (modifies `cover-letter`) | 🚧     |

- `cover-letter-pdf-export`: a cover letter could only leave the product as clipboard text. It is
  now downloadable as a **PDF**, produced by the renderer that produces resumes, from the same
  component the letter view draws — through the same gates: owner-scoped, `template_export` on the
  server, unmetered. **Zero LLM spend.**

## Phase 35 — The letter, in the candidate's own words

| #   | Change                 | Capabilities              | Status |
| --- | ---------------------- | ------------------------- | ------ |
| 83  | `cover-letter-editing` | (modifies `cover-letter`) | 🚧     |

- `cover-letter-editing`: a written letter was final — fixing a word meant writing a new one, at
  the cost of a model call. The letter's dialog now **edits in place**: the name, the date, and the
  letter as prose, stored by an unmetered `PATCH`. Revising is typing, so it is free and repeatable,
  and the download renders what was revised. **Zero LLM spend.**

## Phase 36 — A shelf of templates

| #   | Change                       | Capabilities                                      | Status |
| --- | ---------------------------- | ------------------------------------------------- | ------ |
| 84  | `template-catalog-expansion` | (modifies `template-rendering`, `marketing-site`) | 🚧     |

- `template-catalog-expansion`: four templates becomes seventeen — Ivy League, Classic, Compact,
  Timeline, Modern, Stylish, Creative, Contemporary, Double Column (and with logos), Elegant (and
  with logos) and Polished. Each is built from the shared kit, holds every section the resume
  record can express, and draws **initials** where its reference shows a photo or a logo, since
  the resume stores neither. The landing gallery becomes a curated shop window. The four sections
  the references draw and the record cannot hold are #85's, not this change's. **Zero LLM spend.**

| #   | Change                       | Capabilities                                                        | Status |
| --- | ---------------------------- | ------------------------------------------------------------------- | ------ |
| 85  | `resume-supporting-sections` | (modifies `domain-model`, `template-rendering`, `template-editing`) | 🚧     |

- `resume-supporting-sections`: the references draw nine sections and the templates draw five.
  `ResumeObject` gains **achievements**, **courses**, **passions** and **languages** — the first
  three a title over a paragraph, the last a name and a level from a closed scale of five — and
  all seventeen templates render all four, placed to their own reference. Each is offered empty
  in the builder and omitted from a read-only page, so a candidate can fill a section they do not
  yet have. Languages stops being read out of a skills group whose category happens to say
  "Languages", and the five-dot meter becomes legal because a stored level backs every step of
  it. The writer can express none of the four, so none can be invented. **Zero LLM spend.**

## Phase 37 — The interview as a conversation, not a page

| #   | Change                   | Capabilities              | Status |
| --- | ------------------------ | ------------------------- | ------ |
| 86  | `interview-coach-dialog` | (modifies `tailoring-ux`) | 🚧     |

- `interview-coach-dialog`: the interview leaves the page for a soft, content-sized dialog in the
  cover-letter composer's frame. It opens on a centred briefing — the role, how many questions,
  how many are must-haves, and three steps for answering — then asks one question per card with a
  segmented progress bar, role cards for "where did you do this?", and a way back to change an
  answer. Answers still leave in one batch. An unfinished interview opens in place from the
  library and the saved-resume page instead of navigating away. **Zero LLM spend.**

| #   | Change                   | Capabilities                                | Status |
| --- | ------------------------ | ------------------------------------------- | ------ |
| 87  | `review-on-saved-resume` | (modifies `tailoring-ux`, `resume-library`) | 🚧     |

- `review-on-saved-resume`: finishing the interview opens the saved resume, which becomes the one
  review — template, match before and after, requirements, improvements and gaps. The offer to keep
  the experience moves there as an "Add to profile" action with a callout on arrival, starting the
  same metered ingestion and merge review. The in-flow review and its card are deleted. **Zero LLM
  spend.**

## Phase 38 — Writing like a recruiter who knows the field

| #   | Change                 | Capabilities                                                             | Status |
| --- | ---------------------- | ------------------------------------------------------------------------ | ------ |
| 88  | `expert-resume-writer` | (modifies `tailoring-pipeline`, `resume-knowledge-base`, `domain-model`) | 🚧     |

- `expert-resume-writer`: the three calls stay three. `job_analyst` adds a role profile — the
  field and how results are judged in it — so `gap_analyst` asks the questions a recruiter in that
  field would, and the writer orders each role's bullets by relevance, cuts to a bullet budget by
  recency, writes a structured summary in plain language, and expresses results in the field's own
  measures. Every stated fact — figures, employers, titles, years, certifications, schools — is
  verified in code against the resume and answers, stuffed skills are dropped, the cover letter
  gets the same figure check, and quality is recorded as counts on the writer's span. **No new LLM call; expected flat-to-lower cost.**

| #   | Change               | Capabilities           | Status |
| --- | -------------------- | ---------------------- | ------ |
| 89  | `compact-plan-usage` | (modifies `app-shell`) | 🚧     |

- `compact-plan-usage`: the plan card leaves the middle of the sidebar and becomes one line of the
  account card — a usage ring, what is left, and an always-visible Upgrade. The line opens the
  details (meter, bought resumes, when the allowance returns); a collapsed rail keeps the ring.

| #   | Change                    | Capabilities                  | Status |
| --- | ------------------------- | ----------------------------- | ------ |
| 90  | `add-from-career-profile` | (modifies `template-editing`) | 🚧     |

- `add-from-career-profile`: every entry's editing actions gain "Add from career profile" — a
  picker of the profile's entries in that section that the resume does not carry yet, inserted
  below in one undo step. No retyping, no trip to the profile, no model call.

| #   | Change          | Capabilities            | Status |
| --- | --------------- | ----------------------- | ------ |
| 91  | `template-i18n` | `template-localization` | 🔨     |

- `template-i18n`: the resume library speaks the candidate's language — the part #74 left English.
  `libs/resume-templates` ships its own JSON catalogs (`en`, `es`) resolved with no i18n
  dependency, English fallback per message, and any consumer can add a language with one file —
  the library is headed for open source. The **editor language** (controls, guidance, warnings)
  follows the app; the **document language** (default headings, language levels) is
  `presentation.language`, stored and honoured by the PDF export, English when absent. Nouns carry
  their grammatical forms so no sentence is assembled from English. **Zero LLM spend**; **no PII**.

| #   | Change             | Capabilities                    | Status |
| --- | ------------------ | ------------------------------- | ------ |
| 92  | `llm-call-hygiene` | (modifies `tailoring-pipeline`) | ✅     |

- `llm-call-hygiene`: the model adapter asks for schema-constrained output instead of a forced
  tool call, hands the repair loop the response the model actually produced (it was receiving
  `null`), sets reasoning explicitly instead of inheriting each model's default, and does not
  repair a response that hit `max_tokens` or was refused. Fewer full-price repairs; **no PII**.

| #   | Change                | Capabilities          | Status |
| --- | --------------------- | --------------------- | ------ |
| 93  | `shared-prompt-cache` | (modifies `runs-api`) | ✅     |

- `shared-prompt-cache`: the system prompt plus the output schema is most of every request
  (5.0k of ~5.7k tokens on the writer) and identical for every user, but it was only cached
  together with one candidate's resume. The adapter now marks the system block too, so one
  user's call warms the cache for the next: ~40% off a run with the cache warm, nothing extra
  with it cold. The shared entry holds no personal data; the 5-minute TTL stays.

| #   | Change                  | Capabilities                                 | Status |
| --- | ----------------------- | -------------------------------------------- | ------ |
| 94  | `api-protection`        | `api-protection` (modifies `authentication`) | ✅     |
| 95  | `error-reporting`       | (modifies `observability`)                   | ✅     |
| 96  | `process-failure-audit` | `failure-audit` (modifies `runs-api` view)   | ✅     |

- `api-protection`: bodies bounded before they are read (7 MB uploads, 1 MB elsewhere);
  per-account hourly limits on uploads, source additions, exports and rewrites, counted in
  Firestore; a max-instances ceiling; security headers; dev auth and the memory store refused
  in a deployed runtime. **No PII** — counters hold a uid and counts.
- `error-reporting`: expected outcomes become an explicit short list and everything else is
  reported, including failures a route handles itself (45 local catch sites reported nothing)
  and swallowed follow-up writes. Every domain error gets a deliberate status; error responses
  carry the report's reference.
- `process-failure-audit`: every failure leaves a `process_failures` record — process, step,
  subject, error class, attempt, Sentry reference and how to retry it — written by the same seam
  that reports it. `POST /runs/:id/retry` resumes a failed run from its failed step; the app
  offers "Try again" everywhere a process can fail. Records hold ids and codes only, expire in 30
  days, and are deleted with the account.

## Phase 39 — Accounts nobody uses

| #   | Change                    | Capabilities                  | Status |
| --- | ------------------------- | ----------------------------- | ------ |
| 97  | `inactive-account-expiry` | (modifies `account-deletion`) | ⬜     |

- `inactive-account-expiry`: delete an account after 24 months without a sign-in, through #28's
  deletion machinery, after a notice sent 30 and 7 days before. Needs transactional email, which the
  product does not have yet — that is why #28 states "until you delete it" instead. The inventory's
  `until_deleted` entries gain the inactivity bound, and the privacy policy the period.

## Phase 40 — Carrying real traffic

| #   | Change                | Capabilities                                                  | Status |
| --- | --------------------- | ------------------------------------------------------------- | ------ |
| 98  | `production-capacity` | `production-capacity` (modifies `api-protection`, `runs-api`) | ✅     |

- `production-capacity`: two functions, one app — `api` (quick, concurrency 80, one warm
  instance) and `apiWork` (model calls, extraction, rendering; 1 GiB, concurrency 8) — with
  instance bounds as deploy params and the web routing long work to `VITE_API_WORK_URL`. A
  provider at capacity is `503 model_busy` with `Retry-After`, never a generic failure. Runs
  store their own summary so a listing never reads resume text; `GET /runs` pages by cursor.
  App Check and verified email are staged switches, off by default. A canned model plus an
  unrefusing meter (`CVGS_LLM=fake` + `CVGS_LOAD_TEST=1`, refused in production) make a staging
  load test free; `tools/load-test/run.mjs` drives it. `tools/setup-monitoring.sh` creates
  uptime checks, alerts and a budget. Documented in `docs/production-capacity.md`. **Zero LLM
  spend; no PII added.**

## Phase 41 — One record, kept in step

| #   | Change               | Capabilities                               | Status |
| --- | -------------------- | ------------------------------------------ | ------ |
| 99  | `global-resume-sync` | (modifies `profile-ingestion`, `runs-api`) | ✅     |

- `global-resume-sync`: adding a resume to the global resume merges the resume **as its owner
  sees it** (edits applied, unfinished entries left out). The merge now covers every field:
  details the record lacks are added, lists are combined without duplicates, and a name,
  email, phone or location both sides state differently is put to the person. The review
  counts new details. A resume written **from** the global resume keeps the record's contact
  details and links, and its languages, achievements, courses, passions and custom sections
  arrive as editable additions. **Zero LLM spend; no new PII.**

## Phase 42 — One resume, every language

| #   | Change               | Capabilities                                     | Status |
| --- | -------------------- | ------------------------------------------------ | ------ |
| 100 | `resume-translation` | `resume-translation` (modifies `usage-metering`) | ✅     |

- `resume-translation`: a **Translate** menu on the resume preview switches the resume to one of
  18 languages; the chosen language becomes the main resume. Every language is kept as an
  internal version tagged with a content hash and a lineage, so switching back is free until the
  resume is edited, which outdates the others. Only translatable text is sent, deduplicated,
  with translation memory in both directions, on the cheapest tier, metered on its own
  allowance (Free 5 / Starter 50 / Pro 200). Versions are declared in the data inventory,
  deleted with the resume and the account, and exported.

## Phase 43 — Prices that cover their cost

| #   | Change             | Capabilities                                                                     | Status |
| --- | ------------------ | -------------------------------------------------------------------------------- | ------ |
| 101 | `pricing-revision` | (modifies `billing-plans`, `plan-selection`, `usage-metering`, `marketing-site`) | 🚧     |

- `pricing-revision`: prices reset against measured costs (`docs/unit-economics.md`). Pro keeps
  $29.95 a month with 100 tailorings or letters and 100 translations (was 150 and 200);
  quarterly $23.95 and annual $19.95 a month (were $22.95 and $20.95), so no term loses money
  even at full use. Credits priced by volume on the same slider (70¢ from 10, 60¢ from 25, 50¢
  from 60), never charging more for fewer. Allowance figures in copy come from the catalog in
  every locale. Affiliate terms rated by purchase (30% monthly, 20% longer terms, 25% credits)
  for 12 months, 60-day window. **Zero LLM spend; no PII.**

## Phase 44 — A hero that shows the product

| #   | Change                | Capabilities                | Status |
| --- | --------------------- | --------------------------- | ------ |
| 102 | `marketing-hero-demo` | (modifies `marketing-site`) | 🔨     |

- `marketing-hero-demo`: the hero becomes a light split band (brand pill, headline and rule,
  one primary action, three checked facts) with a 30-second looping demo on a slanted light-blue
  panel, in markup and CSS only: an accounting posting read, its requirements tagged Strong /
  Partial / Gap, one question answered, two bullets rewritten before and after, and the finished
  resume rendered in the Executive template with the match rising from 58% to 89%. Still for
  reduced motion, pauses on hover, no script, image or video. The H1 carries "resume". **Zero LLM
  spend; no PII** (every line is invented).

## Phase 45 — What comes after the match

| #   | Change                    | Capabilities                | Status |
| --- | ------------------------- | --------------------------- | ------ |
| 103 | `marketing-also-included` | (modifies `marketing-site`) | 🔨     |

- `marketing-also-included`: a "More than the resume" band between the template gallery and the
  pricing — cover letter, translation (language count read from `TRANSLATION_LANGUAGES`), and
  editing, templates and PDF export — three cards, each a decorative mock above one sentence.
  Kept out of the hero, which sells one story. Depends on #102. **Zero LLM spend; no PII.**

## Phase 46 — One story, and the second application

| #   | Change                           | Capabilities                | Status |
| --- | -------------------------------- | --------------------------- | ------ |
| 104 | `marketing-career-profile-story` | (modifies `marketing-site`) | 🔨     |

- `marketing-career-profile-story`: the problem section points each problem at the demo step that
  fixes it and shows the demo's before-and-after, then hands on to the steps; a new band explains
  the career profile — started by the first match, grown by answers the candidate chooses to keep,
  merged from older resumes without invention, on the free plan and kept until deleted (not
  "forever": #97). Depends on #103. **Zero LLM spend; no PII.**

## Phase 47 — Every template, on the page

| #   | Change                        | Capabilities                | Status |
| --- | ----------------------------- | --------------------------- | ------ |
| 105 | `marketing-template-carousel` | (modifies `marketing-site`) | 🔨     |

- `marketing-template-carousel`: all 17 templates in the landing gallery, each panel written from
  a real render through the export bundle, each with its own invented candidate in both
  languages; an endless carousel in the page script that stops under the pointer or focus and
  yields to manual scrolling (clones hidden from assistive tech; plain row without the script or
  with reduced motion). Gallery budget 6 → 12 KB gzipped (measured 9.5). Fixes Executive's rule-grey ink found
  in the audit. Depends on #104. **Zero LLM spend; no PII.**

## Phase 48 — What the leaders do, where it is true

| #   | Change                              | Capabilities                | Status |
| --- | ----------------------------------- | --------------------------- | ------ |
| 106 | `marketing-examples-and-conversion` | (modifies `marketing-site`) | 🔨     |

- `marketing-examples-and-conversion`: the tactics common to eight leading resume products that
  are true here — a resume example page per template and language (generated at build, labelled
  invented, with the template's ATS guarantees), a chatbot/by-hand comparison, honesty and an
  upload way in on the first screen, `/llms.txt`, and a sitemap generated from the route table.
  Rejects user counts, ratings, logo walls and testimonials until they exist. Depends on #105.
  **Zero LLM spend; no PII.**

## Phase 49 — Free is a grant, not a subscription

| #   | Change                     | Capabilities                                 | Status |
| --- | -------------------------- | -------------------------------------------- | ------ |
| 107 | `free-plan-one-time-grant` | (modifies `usage-metering`, `billing-plans`) | 🔨     |

- `free-plan-one-time-grant`: the Free plan's allowances (2 tailorings or letters, 2
  translations, 5 career-profile additions) are granted once per account and never renew, like
  credits that come with the account; paid plans keep their monthly allowance. Counted on the
  same usage document in counters the month roll carries, so a downgrade grants nothing new.
  Existing free accounts keep what they used this month. Every "each month" said of Free is
  rewritten. Depends on #101. **Zero LLM spend; no PII.**

## Phase 50 — Knowing what works

| #   | Change                 | Capabilities              | Status |
| --- | ---------------------- | ------------------------- | ------ |
| 108 | `cookieless-analytics` | `product-analytics` (new) | 🔨     |

- `cookieless-analytics`: Umami Cloud counts visits on the site and the app, and three funnel steps
  (signed up, checkout started, purchased). Production hosts only, Do Not Track honoured, no
  cookies, no identifiers; the app scrubs document ids and every non-campaign query parameter
  before sending. Disclosed in the privacy policy and the processor inventory. Depends on #107.
  **Zero LLM spend; no PII sent.**

## Phase 51 — Protection within the free tier

| #   | Change                | Capabilities                | Status |
| --- | --------------------- | --------------------------- | ------ |
| 109 | `app-check-free-tier` | (modifies `api-protection`) | 🔨     |

- `app-check-free-tier`: App Check tokens on demand with no background refresh (a 6-hour TTL keeps
  reCAPTCHA inside its 10,000-assessment free tier), reCAPTCHA's notice on the sign-in page in place
  of its badge, and reCAPTCHA disclosed in the privacy policy and processor inventory. Depends on
  #98 and #108. **Zero LLM spend.**

## Phase 52 — Security hardening

| #   | Change                   | Capabilities         | Status |
| --- | ------------------------ | -------------------- | ------ |
| 110 | `web-security-hardening` | `web-security` (new) | 🔨     |

- `web-security-hardening`: vulnerable transitive dependencies pinned to patched versions (high
  8 → 0) and a CI gate on high and critical advisories; Dependabot weekly; the app gets
  `X-Frame-Options: SAMEORIGIN`, a `Permissions-Policy`, and a Content Security Policy that is
  report-only (to Sentry) until a week of real use reports nothing. Depends on #109.
  **Zero LLM spend.**

## Phase 53 — Templates as descriptions

| #   | Change                  | Capabilities              | Status |
| --- | ----------------------- | ------------------------- | ------ |
| 111 | `declarative-templates` | `template-compiler` (new) | 🔨     |

- `declarative-templates`: a template described in YAML (header, sections, entry arrangement, class
  prefix) plus its CSS, compiled at build time into checked-in React over the shared kit, with a CI
  drift check and hand-written React kept as an escape hatch. Prototype on Harvard only; it replaces
  the hand-written component only at DOM and PDF parity and at most a fifth of the source. Depends on
  #110. **Zero LLM spend; no PII.**

## Phase 54 — Layout trees for described templates

| #   | Change             | Capabilities                   | Status |
| --- | ------------------ | ------------------------------ | ------ |
| 112 | `template-layouts` | (modifies `template-compiler`) | 🔨     |

- `template-layouts`: the description becomes a layout tree — rows and stacks nested to any depth,
  any number of columns, header parts and sections as leaves — styled through classes and custom
  properties with zero-specificity defaults (`kit/layout.css`). The schema refuses layouts the
  paginator cannot break. Covers every piece the catalog uses, plus a `component` slot; all 17
  templates described and generated at DOM parity. Depends on #111.
  **Zero LLM spend; no PII.**

## Phase 55 — Landing previews from template descriptions

| #   | Change                                | Capabilities                | Status |
| --- | ------------------------------------- | --------------------------- | ------ |
| 113 | `template-previews-from-descriptions` | (modifies `marketing-site`) | 🔨     |

- `template-previews-from-descriptions`: the landing gallery's panels become the real templates —
  the real components server-rendered read-only at build time, pinned DOM-for-DOM to the browser
  render, styled by the templates' own CSS pruned to 10.8 KB gzipped (only on pages with a
  preview; `site.css` loses its 4.3 KB `.tp` block). Gallery markup budget 12 → 14 KB. Replaces
  the hand-kept copies whose likeness drifted silently. Depends on #112. **Zero LLM spend; no PII.**

## Phase 56 — Template fidelity

| #   | Change                   | Capabilities                                         | Status |
| --- | ------------------------ | ---------------------------------------------------- | ------ |
| 114 | `template-fidelity-pass` | (modifies `template-compiler`, `template-rendering`) | 🔨     |

- `template-fidelity-pass`: phase 1 replaces comma runs with aligned columns in the shared kit —
  skills groups as an invisible table (`groups: grid`: category column, one skill per cell,
  stacked in a narrow column), certifications as a list, languages with name, level and meter in
  fixed columns — and switches the templates that printed comma runs. Phase 2 compares each of the
  17 templates with its reference and corrects it. Depends on #113. **Zero LLM spend; no PII.**

## Phase 57 — Skills as underlined tags

| #   | Change                | Capabilities                                         | Status |
| --- | --------------------- | ---------------------------------------------------- | ------ |
| 115 | `template-skill-tags` | (modifies `template-compiler`, `template-rendering`) | 🔨     |

- `template-skill-tags`: Timeline, Stylish, Creative, Double Column and Double Column with Logos
  print skills as their references do — each skill a word over a short grey rule of its own width,
  several to a row. One shared kit variant (`tpl-keywords--tags`) and one format option
  (`groups: tags`, Stylish's category subheadings over each group's tags); the templates set only
  variables measured from the 200 dpi originals. Depends on #114. **Zero LLM spend; no PII.**

## Phase 58 — Ten new templates

| #   | Change              | Capabilities                    | Status |
| --- | ------------------- | ------------------------------- | ------ |
| 116 | `ten-new-templates` | (modifies `template-rendering`) | 🔨     |

- `ten-new-templates`: Crimson, Engineer, Split, Academic, Alta, Prism, Hipster, Scholar,
  Portrait and Curve, reproducing ten widely used LaTeX designs (origins and licences in
  `docs/template-references/README.md`). Phase A registers all ten everywhere with a minimal,
  conformant description each and splits the static stylesheet per template; phase B builds the
  ten in parallel, one author per template folder. Prism, Hipster and Portrait disclose that they
  are not built for screening systems and stay out of the marketing gallery. Letter only; A4 and
  new fonts are open questions. Depends on #115. **Zero LLM spend; no PII.**

## Phase 59 — Try before signing up

| #   | Change                    | Capabilities                                                  | Status |
| --- | ------------------------- | ------------------------------------------------------------- | ------ |
| 117 | `guest-try-before-signup` | `guest-access` (modifies `authentication`, `auth-experience`) | 🔨     |

- `guest-try-before-signup`: a visitor from the landing page starts a blank resume or uploads one
  and edits it without signing up, as a Firebase anonymous (guest) account. The server serves a guest
  only an explicit allowlist; download, tailoring, cover letters and translation ask for sign-up,
  which links the credential to the same account and continues the action (an existing account
  claims the guest's documents). App Check is required for guests; one upload per guest, a
  per-address limit and a global daily budget bound spend. Unclaimed guest data is erased after 7
  days. Depends on #116. **One extractor call per guest at most; guest PII held ≤ 7 days.**

## Phase 60 — The walkthrough on the landing page

| #   | Change                 | Capabilities                | Status |
| --- | ---------------------- | --------------------------- | ------ |
| 118 | `marketing-hero-video` | (modifies `marketing-site`) | 🔨     |

- `marketing-hero-video`: the English hero's markup demo becomes the recorded walkthrough
  (Daniela, a senior accountant, from sign-up to cover letter, narrated and captioned). It plays
  muted on arrival with the browser's controls, and while playing it docks to a corner player
  over every section once the hero scrolls away; closing it pauses it for the visit. 1080p and
  720p encodings with a poster under `/media/`, immutable. The page's one script gains play and
  docking, its CSP hash updated; the CSP gains `media-src 'self'`. Spanish keeps the markup demo.
  Depends on #102. **Zero LLM spend; no PII.**

## Phase 61 — Copy that speaks to the reader, and search hygiene

| #   | Change               | Capabilities                | Status |
| --- | -------------------- | --------------------------- | ------ |
| 119 | `marketing-copy-seo` | (modifies `marketing-site`) | 🔨     |

- `marketing-copy-seo`: the landing page's headings and leads name the reader's situation and
  payoff instead of the mechanism (hero eyebrow and sub, problem, how, fit, proof, included,
  pricing, closing), in English and Spanish, plus an FAQ entry on whether recruiters can tell AI
  wrote it. SEO: a `VideoObject` for the hero walkthrough, playback deferred to the load event,
  and template card headings that hold only the name. The Spanish page carries the walkthrough
  too (Spanish labels; narration in English). Depends on #118. **Zero LLM spend; no PII.**

## Phase 62 — Knowing what is live, and putting it back

| #   | Change               | Capabilities               | Status |
| --- | -------------------- | -------------------------- | ------ |
| 120 | `release-versioning` | `release-management` (new) | 🔨     |

- `release-versioning`: every production deploy is a calendar-versioned release
  (`vYYYY.MM.DD.N`), tagged and published with a manifest of everything live — both Hosting
  sites, every API revision, both rulesets, the render digest — stored in the project's releases
  bucket. `/health` and the SPA report their release. One workflow restores a release across every
  surface (SPA, then API, then rules), verifies it, and freezes deploys until the freeze is lifted.
  SemVer for published contracts is recorded for `developer-api-v1`. Proven on
  `resume-graph-stack-staging`. **Zero LLM spend; no PII.**

## Phase 63 — The builder as a public package

| #   | Change                 | Capabilities                                                 | Status |
| --- | ---------------------- | ------------------------------------------------------------ | ------ |
| 121 | `resumekit-extraction` | `template-distribution` (new); modifies `template-rendering` | 🔨     |

- `resumekit-extraction`: `libs/resume-templates` and the zod schemas it is typed against move, with
  history, to the public `rocketbyte/resumekit` repo as `@resumekit/react` and `@resumekit/schema`
  (MIT; ESM + types; peers for React and zod; Changesets; npm trusted publishing with provenance).
  resumegraph pins both through a pnpm catalog, `libs/core` re-exports the schemas, and a
  `@resumekit/source` export condition plus `pnpm dev:link` gives a no-build, no-reinstall loop
  against a sibling checkout. Depends on #120. **Zero LLM spend; no PII.**

## Phase 64 — The job search, organized

The product ends at the document; the search it serves is tracked somewhere else. This phase adds
a tracker that connects the two, so the whole application workflow lives in one place instead of a
spreadsheet or Notion: every application with its stage, salary, posting, the generated resume and
letter it was sent with, the interview rounds on a calendar, and the next action. **Free on every
plan** — the reason a free account comes back between tailorings — and **zero LLM spend**. **No
personal data about people**: no contacts, interviewers or referrers, and no free-text field that
invites a name. The salary the candidate **asked for** is kept per application, since it differs on
each one. Nothing is uploaded or stored as a file: the documents of an application
are the resumes and letters the product generated, linked by id. One new sidebar group, **Job
search** (Applications · Calendar), above Workspace.

| #   | Change                            | Capabilities                                                                                                     | Status |
| --- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------ |
| 122 | `job-applications-core`           | `job-applications` (new)                                                                                         | 🔨     |
| 123 | `web-redesign`                    | modifies `design-system`                                                                                         | ✅     |
| 124 | `application-tracker`             | `application-tracker` (new); modifies `app-shell`                                                                | 🔨     |
| 125 | `application-documents`           | modifies `job-applications`, `application-tracker`, `runs-api`, `resume-library`, `cover-letter`, `tailoring-ux` | 🔨     |
| 126 | `interview-schedule`              | `interview-schedule` (new); modifies `application-tracker`                                                       | 🔨     |
| 127 | `application-reminders`           | `application-reminders` (new); modifies `interview-schedule`, `application-tracker`, `app-shell`                 | 🔨     |
| 128 | `job-search-insights`             | `job-search-insights` (new)                                                                                      | 🔨     |
| 129 | `calendar-feed`                   | modifies `interview-schedule`                                                                                    | ✅     |
| 130 | `developer-api-v1`                | `developer-api` (new)                                                                                            | ✅     |
| 131 | `web-classic-look-buddy`          | modifies `design-system`                                                                                         | 🔨     |
| 132 | `web-dead-code-cleanup`           | modifies `design-system`                                                                                         | 🔨     |
| 133 | `web-maintainability-foundations` | modifies `monorepo-workspace`                                                                                    | 🔨     |
| 134 | `web-one-component-library`       | modifies `design-system`                                                                                         | 🔨     |
| 135 | `web-behaviour-tests`             | modifies `monorepo-workspace`                                                                                    | 🔨     |
| 136 | `workspace-typescript-and-name`   | modifies `monorepo-workspace`                                                                                    | 🔨     |
| 137 | `web-tailwind-styles`             | modifies `design-system`                                                                                         | 🔨     |
| 138 | `web-clean-calm`                  | modifies `design-system`                                                                                         | 🔨     |
| 139 | `tailor-wizard`                   | modifies `tailoring-ux`, `runs-api`                                                                              | ✍️     |
| 140 | `tailor-wizard-polish`            | modifies `tailoring-ux`, `domain-model`, `answer-attribution`                                                    | ✍️     |
| 141 | `browser-extension`               | `browser-extension` (new), modifies `authentication`                                                             | ✍️     |
| 142 | `public-resume-link`              | `resume-sharing` (new), modifies `data-retention`                                                                | ✍️     |
| 143 | `web-soft-look`                   | modifies `design-system`                                                                                         | ✍️     |
| 144 | `web-coach-buddy`                 | modifies `design-system`                                                                                         | ✍️     |
| 145 | `skills-assessments-soon`         | `skills-assessments` (new)                                                                                       | ✍️     |
| 146 | `skills-assessments-core`         | modifies `skills-assessments`, `resume-sharing`                                                                  | ✍️     |
| 147 | `web-warm-look`                   | modifies `design-system`, `app-shell`, `skills-assessments`                                                      | ✍️     |
| 148 | `assessment-question-pools`       | modifies `skills-assessments`                                                                                    | ✍️     |
| 149 | `assessment-plan-allowance`       | modifies `usage-metering`, `skills-assessments`, `billing-plans`                                                 | ✍️     |
| 150 | `marketing-site-refresh`          | modifies `marketing-site`, `design-system`                                                                       | ✍️     |
| 151 | `web-professional-tone`           | modifies `design-system`                                                                                         | ✅     |
| 152 | `tailor-wizard-simple`            | modifies `tailoring-ux`                                                                                          | ✅     |
| 153 | `web-canvas-type`                 | modifies `design-system`                                                                                         | ✅     |
| 154 | `template-preview-images`         | modifies `tailoring-ux`                                                                                          | ✅     |
| 155 | `marketing-soft-colours`          | modifies `marketing-site`                                                                                        | ✅     |
| 156 | `api-route-hygiene`               | modifies `api-protection`                                                                                        | ✍️     |
| 157 | `marketing-gallery-images`        | modifies `marketing-site`                                                                                        | ✍️     |
| 158 | `guest-pages-wizard-style`        | modifies `guest-access`                                                                                          | ✍️     |
| 159 | `menu-referral`                   | visual only (shell)                                                                                              | ✍️     |
| 160 | `referral-program`                | `referrals` (modifies `payments`, `data-retention`)                                                              | 🔨     |
| 161 | `cancelled-plan-allowance`        | modifies `usage-metering`, `payments`                                                                            | 🔨     |
| 162 | `payment-events-hardening`        | modifies `payments`                                                                                              | 🔨     |
| 163 | `subscription-refund-reverts`     | modifies `payments`                                                                                              | 🔨     |
| 164 | `free-forever-coupons`            | `coupons`                                                                                                        | 🔨     |
| 166 | `editor-style-panel`              | modifies `template-editing`                                                                                      | 🔨     |
| 167 | `resume-photo`                    | modifies `template-editing`, `resume-sharing`                                                                    | 🔨     |
| 168 | `library-real-thumbnails`         | modifies `resume-library`                                                                                        | 🔨     |
| 169 | `resume-watermark`                | modifies `pdf-export`, `billing-plans`, `template-editing`, `resume-sharing`                                     | ✅     |
| 170 | `get-started-checklist`           | `get-started` (modifies `user-profile`)                                                                          | 🔨     |
| 171 | `extension-autofill`              | modifies `browser-extension`                                                                                     | 🔨     |
| 172 | `board-saved-column`              | modifies `application-tracker`                                                                                   | 🔨     |
| 173 | `career-profile-plain-editor`     | modifies `global-resume`                                                                                         | 🔨     |
| 174 | `resumekit-0-9-templates`         | modifies `template-rendering`, `marketing-site`                                                                  | 🔨     |
| 175 | `marketing-story-slide-in`        | modifies `marketing-site`                                                                                        | ✅     |
| 176 | `account-time-zone`               | modifies `user-profile`, `user-preferences`, `interview-schedule`                                                | 🔨     |
| 177 | `google-calendar-sync`            | `google-calendar-sync` (modifies `interview-schedule`, `marketing-site`)                                         | ✅     |
| 178 | `editor-clean-of-watermarks`      | modifies `template-editing`                                                                                      | ✅     |
| 179 | `follow-up-keeps-edits`           | modifies `template-editing`, `runs-api`, `failure-audit`                                                         | ✅     |
| 180 | `ai-cost-and-speed`               | `ai-step-config`, `ai-benchmark` (modifies `tailoring-pipeline`, `runs-api`, `domain-ports`, `tailoring-ux`)     | ✅     |
| 181 | `recruiter-ready-resumes`         | modifies `resume-knowledge-base`, `tailoring-pipeline`, `ai-benchmark`                                           | ✅     |
| 182 | `fuller-resumes`                  | modifies `tailoring-pipeline`                                                                                    | ✅     |
| 183 | `pro-300-unlimited`               | modifies `billing-plans`, `usage-metering`, `cover-letter`, `api-protection`, `plan-selection`, `marketing-site` | ✍️     |

- `pro-300-unlimited`: **Pro limits one thing, 300 matched resumes a month; cover letters, translations, career profile additions and assessments are unlimited**, with stated daily safety limits. Pro falls to $19.95 a month quarterly and $16.95 annually; monthly stays $29.95. Pay as you go falls to $0.50, $0.40 and $0.30 by quantity, a credit really includes its cover letter, and the plans are described again in both languages. Depends on #180, #181 and #182 being live. **No new model calls; no PII change.**
- `fuller-resumes`: **a first draft that leaves out figures it had room for, or a must-have its summary could name, is asked for once more**. Depends on #181. **Paid benchmark runs, with the owner's approval; no PII change.**
- `recruiter-ready-resumes`: **the tailored resume follows recruiting practice, not only the benchmark**. Limits stay out of the resume, the summary stops copying the bullets, each skill is listed once, and a change of field is named. Three new measures. Depends on #180. **Paid benchmark runs, with the owner's approval; no PII change.**
- `ai-cost-and-speed`: **every AI step measured, then made cheaper and faster**. A benchmark on made-up resumes records tokens, cost, time and quality per step before and after; one configuration file holds every prompt, model and setting; each step moves to the cheapest model that keeps its quality, with a stronger one for the last attempt; the writer really streams. Depends on #93, #100 and #179. **Paid benchmark runs capped at $10, with the owner's approval; less personal data returned by the model.**
- `follow-up-keeps-edits`: answering a follow-up on a **finished resume keeps the candidate's edits on the entries they were made on**, instead of laying them over the new text by position, and always shows the new answer. The finished resume stays as it was until the rewrite succeeds, so a failure changes nothing. Depends on #140 and #166. **No new model call; no new personal data.**
- `editor-clean-of-watermarks`: the **editor's page carries no watermark** on screen, neither Resume Graph's nor the candidate's own. The preview, shared links, the PDF and a print from the editor keep both. Depends on #169. **Web only; no API, model or PII change.**
- `account-time-zone`: the account has a **time zone**, chosen in Settings and AST (`America/Santo_Domingo`) until then, used by the calendar, reminders, Up next and Insights instead of the browser's. The device's zone is offered once. **Zero LLM spend; one field on the profile.**
- `google-calendar-sync`: **two-way sync with the owner's main Google calendar**. New Google events are faded suggestions to **Add** or **Dismiss**, counted on the Calendar menu; rounds scheduled here appear there. Narrowest scope, encrypted credentials, notifications backed by a six-hour check, never emails guests. A round may have no application. Hidden until its client id is set. Depends on #176. **Zero LLM spend; three new stores.**
- `marketing-story-slide-in`: the home page's four story steps **arrive softly from alternating sides** as
  they scroll in, text and screen together. CSS only, still under reduced motion and in browsers
  without scroll-driven animation. Replaces the switched-off rise effect. **No script, API, model or
  PII change.**
- `extension-autofill`: on an employer's application form, the extension **shows the details it
  will use, from the chosen resume** (gaps named, an edit link), then **fills the contact and
  education fields** (name, email, phone, location, LinkedIn, GitHub, website, current title and
  company, school, degree, field, graduation year), **attaches that resume as a PDF** — the one
  linked to this application first, else the newest — and **adds the cover letter** (PDF or text).
  It also offers **Tailor a new resume to this job**, saves the **posted salary** and a **note**
  with a job, and opens on **Alt+Shift+R**. **Right-click a selection** to save it as a job or
  **tailor to it in the background** (`POST /runs/unattended` from the career record, one
  tailoring, no questions; icon ✓ when ready, an in-app notice while it is written);
  a **My resumes** tab lists, downloads and opens resumes. Postings in **microdata** (Get on Board)
  are read too. New permission: `contextMenus`. It **never submits**, never answers screening, salary,
  eligibility or demographic questions, never overwrites a field, and is not offered on LinkedIn.
  After the candidate submits on the site, **I submitted it** records the submission through
  `PUT /applications/:id/submission` (creating the application first when untracked). Same
  `activeTab` + `scripting` permissions; **no server change, zero LLM spend; PII held in the
  popup's memory only.**
- `get-started-checklist`: a **Get started card** in the expanded sidebar's empty space, above
  Referral: build your career profile, create your first resume, track your first application,
  test a skill, with **"N of 4 done"** and a meter. Each tick is **decided on the server from the
  record that proves it** (`GET /me/get-started`), never from the monthly allowance or active
  counts, so it cannot untick on its own. It **closes for good** when all four are done or when
  the candidate closes it (`get_started_closed_at` on the profile), after which the shell makes no
  request. **Zero LLM spend; no new PII.**
- `resume-watermark`: **a resume nobody paid for downloads with "Resume Graph" tiled over every
  page** in the brand azure; it is clean when the plan grants `template_export` or the resume was
  **tailored on a paid allowance or a purchased credit** (the run records `funded_by`). The free
  plan's two grants and blank documents on a free account carry it; plain text downloads on every
  plan. The **server decides the mark per render**; nothing the client sends removes it, and the
  cache key includes it. Candidates add **their own watermark** (text, position, colour, opacity)
  on every plan. **Shared links show the mark** their file would carry. Marks are **pictures,
  never PDF text**, so ATS parsing is unchanged. **Zero LLM spend; PII: the candidate's mark text,
  in the presentation, deleted with the resume.**
- `library-real-thumbnails`: a library card shows **the resume itself** (its first page, with its
  edits, style and photo) instead of a drawing of its template. The card fetches its one resume
  only **once it is on screen**, through the endpoint the editor uses, and draws it in the browser;
  the listing stays summary-only. **Zero LLM spend; no new PII.**
- `resume-photo`: the candidate **adds a photo** in any template's portrait slot (press or drop;
  × removes). resumekit prepares it in the browser (centred square, upright, ≤ 512 px, WebP,
  **EXIF dropped**) and it is stored **inline in the presentation** as a `data:` URL; the API
  refuses anything else (no URL the PDF renderer would fetch). **Shares leave it out unless the
  owner ticks Photo.** **Zero LLM spend; PII: the photo, deleted with the resume, the share and the
  account.**
- `free-forever-coupons`: the operator makes **one-use coupons from the terminal**
  (`api:create-coupons`, no route makes one, stored only as a hash). The checkout field becomes
  **Referral or coupon code**. A coupon gives that one account **Pro, complimentary, forever** (the
  existing hand-granted plan) in one transaction with spending it. Checkout then shows **$0.00** and
  **Start using Pro** instead of PayPal. Refused when spent, unknown, or the account already has a
  running plan. **Zero LLM spend; PII: one uid per redeemed coupon, erased with the account.**
- `subscription-refund-reverts`: a refunded subscription payment changed nothing and PayPal kept
  billing. Now a **full refund of the current period's payment ends the plan** (Free, bought credits
  kept) and **PayPal is told to stop billing**, retried until it confirms; an earlier period's
  refund leaves the plan; **partial refunds take nothing back**; the sweep recovers missed refunds.
  **Bought credits are permanent** otherwise. **Zero LLM spend; no PII.**
- `payment-events-hardening`: an audit found no PayPal webhook delivered to production in 30 days
  and no subscription payment ever recorded as a purchase (so no referral commission on one). A
  **6-hourly reconcile sweep** re-reads every open subscription with its **completed payments**,
  and **reports a webhook missing an event type**; `api:sync-payment-webhook` subscribes the one
  list of handled types; a notification that **cannot be applied is reported**, never dropped.
  **Zero LLM spend; no PII.**
- `cancelled-plan-allowance`: a cancelled plan kept renewing its monthly allowance on every month
  boundary until its paid period ended. Now the allowance lasts the **month it was cancelled in**;
  after that only **purchased credits** are drawn, while the plan's features hold to the period
  end, then free. A cancelled record with no period end is free; an active record **16 days past
  its period end** with no renewal is free (manual grants exempt); the **meter reconciles** a stale
  record with the provider, like the usage view. `GET /usage` adds `renews` and `allowance_ended`.
  **Zero LLM spend; no PII.**
- `referral-program`: the referral page had a place and no program. A member now makes **one shared
  code** that anyone can use, valid for **60 days**, then makes a new one. A person who enters it
  (from the `/invite/CODE` page, which names the referrer and the discount even signed out — a new
  account made from it has the code applied and lands on the **plans priced with the discount** — or
  by hand; free-plan accounts only, one code each) gets **a discount on their first payment: 20%
  monthly, 25% quarterly, 30% annual, 15% credits within 30 days of applying it, half to day 60**,
  and the member earns
  **30% of monthly payments, 20% of quarterly and annual ones and 25% of credits** for 12 months
  from that first payment, as long as it comes within 60 days of entering the code. The commission is
  written **in the same transaction as the purchase**, so it cannot be lost or counted twice, and a
  refund or reversal reverses it the same way. No new webhook and no scheduled job: "payable" is a
  commission older than the 30-day hold, worked out when it is read. The page shows how many people
  use the code and the **estimated earnings** (earned so far plus the renewals still to come). The
  copy **sells the benefit ("up to 30%") and never explains the mechanics** (windows, half tier,
  hold, threshold, per-term rates); a screen that needs a figure shows the exact one charged. The
  discount on a plan is a paid first cycle on a separate referral provider plan per tier; on credits, a lower
  order total. Payouts are made by hand. **Zero LLM spend**; PII: a first name and initial shown to
  the referrer, read from the profile, never stored again.
- `tailor-wizard`: tailoring becomes one **full-screen wizard** for guests (`/try/tailor`, the
  landing page's "Match my resume") and accounts (`/resumes/new`, the floating button) — Resume →
  Job → Analysis → Coaching → Building → Template → the preview. The waits show the run's own data:
  the candidate's resume laid out, the posting's requirements settling into met / partial / missing,
  the tailored resume assembling as the writer streams. `POST /runs` adds a projected `requirements`
  list (no resume text). Motion (lazy) + `partial-json`. **Zero added LLM spend; no new PII.**
- `tailor-wizard-polish`: an **honest tailored score** (a requirement the writer names by a keyword
  stays open; an answer counts only once its keyword is on the page — runs no longer all score
  100%), **roles for an uploaded resume** (the gap analyst lists them, so a first tailoring or a
  guest can say where an answer happened), and the wizard finished: a scanned resume page, a
  drafting page on a liquid halo, the improvement leading the Template step, fixed-size inputs.
  Paper shaders + `canvas-confetti` (lazy). **No added model call; roles stored with the run.**
- `browser-extension`: a **Chrome extension** (MV3) that saves the job posting in the current tab to
  the tracker in one click — read on click only (`activeTab`), from the page's `JobPosting`
  structured data, validated by `NewApplicationSchema`, duplicates recognised by link. Signs in once
  through the app's connect page (`POST /auth/extension-token`, a Firebase custom token, allowlisted
  extension ids). **No model call; sends nothing until Save.**
- `public-resume-link`: an owner **shares a frozen copy** of a resume at an unguessable link
  (`/r/{link_id}`), on every plan, with a small "Made with Resume Graph" link. **Contact details
  are removed before the copy is stored** unless the owner shows them; never indexed; stopping
  sharing, deleting the resume or the account erases the copy. A **view count** deduplicated by the
  viewer's browser, storing nothing about viewers; public endpoints limited per address (keyed
  hash), failing closed. A lean second web entry (`share.html`). **No model call.**
- `web-soft-look`: the app stops reading as boring **without leaving soft grey**. Lighter
  hairlines and rounder corners (10 / 14 / 16px), a gentler motion curve, every page in
  Applications' centred column, and **Nunito**, a soft, rounded face.
  Colour carries a role: a violet **spark** hue and a blue-to-violet gradient mark AI work (the
  Tailor action, the avatar), plan ticks are green, Upgrade is accent-tinted. Appearance is one
  row of icons in the account menu. **Tokens plus a few shell components; no data or model
  change.**
- `web-coach-buddy`: the buddy is **Avo, the avocado**, as the design-system spec names it (the
  mole had replaced it without a spec change), and it is shown **only where it coaches**: the
  tailoring wizard and the interview coach. Empty states show their section's icon instead, and
  the buddy leaves errors, the editor and the dialog title. **Ari**, a career coach drawn as a
  person, joins the mole as an alternate. **Inline SVG, no dependency.**
- `skills-assessments-soon`: **Assessments** returns to the sidebar as the last Workspace row,
  marked Soon, and opens a page announcing skills tests (aptitude, technical, personality) so
  candidates can practice before the real one. **Collects nothing; no API or model change.**
- `skills-assessments-core`: Assessments works. Topics are the **career profile's skills** (no
  model call). A full-screen topic page and a **take wizard** (progress, a timer counting up,
  Back/Next, radio and checkbox answers from a registry) grade on the server and show a results
  screen (score ring, per-level scores, review), with Retake. A score is published to every
  public link **only when the owner opts in per topic** ("Verified skills"). Questions come from
  **Synapset** (owner of the `AssessmentProvider` adapter) over a server-only key; it receives
  topic names and answers, never resume text or account ids. One record per account and topic,
  **no answers stored**. **Free, rate limited; no resumegraph model call.**
- `web-warm-look`: the app turns **warm**: cream neutrals under the existing **blue accent**, in
  `warm.css` over the tokens so marketing's surfaces do not move. A smaller type
  scale, plain buttons with a springy press, and three sidebar groups: Job search, Workspace and
  **Your career** (Career profile, Assessments). Assessments gains a Next up card with Avo, a tile
  per skill and **milestones derived from the list, never stored**. **No data, API or model change.**
- `assessment-question-pools`: a **retake brings new questions**. Each topic draws on a pool of up
  to 100 on Synapset, shared by every account and asked for by a fixed brief per kind of skill.
  **Nothing is built until Start**, and pools grow in small chunks. The candidate picks one of eight
  languages, each with its own pool. A **cursor per language** lives with the result, and grading
  moves it; two to four earlier questions mix in, and a spent pool is drawn at random. Lifetime and
  caps are Synapset's. **Positions only; nothing about the candidate leaves the app.**
- `web-professional-tone`: the app looks and sounds like a **professional tool**. The buddy is
  **removed** (Avo, the alternates, their props and keyframes); each screen shows its phase list,
  score, question card, a spinner or a section icon instead. Copy loses its cheering ("Legendary!",
  "You're on a roll") and the coach's first person, in English and Spanish. Supersedes the buddy
  requirements of #131, #144 and #150. **No PII, data, API or model change.**
- `tailor-wizard-simple`: the tailor wizard made **simple and calm**: four steps (Your resume, The
  job, A few questions, Ready), one centred column per screen, one main button. The match is a score
  and two lines with the details one click away; each question asks where it happened (no job
  preselected) and can be **skipped** ("I don't have this experience"). No gradients, halo,
  scanner or confetti. **No API, model or PII change.**
- `web-canvas-type`: the app takes the approved canvas's **type and colour**: Plus Jakarta Sans in
  place of Nunito, slate text and a deeper, calmer accent blue (light theme). The marketing site
  keeps its own stack. **No API, data, model or PII change.**
- `template-preview-images`: the wizard's template picker shows each template as a **real page**:
  the template rendered with an invented sample resume, trimmed to fill one US Letter page and
  photographed at reduced scale as a WebP beside its thumbnail. A generator in
  `tools/template-previews/` re-creates them after a resumekit upgrade. **No API, data or PII change.**
- `marketing-soft-colours`: the marketing site takes the **app's primary blue** and swaps its strong
  colours (saturated bands, the yellow button) for deep, low-chroma tones around that blue. In the
  wizard, the resume sources get soft colour tiles. **No content, API or PII change.**
- `api-route-hygiene`: the API's hand-copied route code becomes shared helpers — one body parser and
  one `400 invalid_request` shape (`{ path, message }` issues), one usage log, one dev-runtime check,
  one allowance refund that reports its own failure, one upload decoder — and two silent failures
  (the cover letter's career-profile read, the template configuration read) now reach Sentry.
  `routes/runs.ts` splits by concern, hot paths read less and in parallel, and a lint rule keeps
  observability SDKs out of routes and adapters. **No endpoint or success-body change; no PII
  change.**
- `marketing-gallery-images`: the landing page's template gallery shows each template as a **photograph
  of its page** (the template picker's generator, `--site`): filled to one US Letter page, in the
  template's real faces, 640 px wide, in English and in Spanish, lazy and size-reserved. The example
  pages keep the live render. **No API, data, model or PII change.**
- `job-applications-core`: an **application** — role and company required; location, work mode,
  employment type, an https posting link (stored, never fetched), source (a fixed set, never free
  text), the posting as pasted,
  deadline, interest, tags — with **compensation** in its own currency and period (posted range,
  asked, offer) and one fixed pipeline: `saved → applied → screening → interviewing → offer →
accepted`, closed as `rejected | withdrawn | no_response`. One pure rule in `libs/core` applies
  every stage change; the server stamps `applied_at`, `closed_at` and a bounded `stage_history`
  (first entry always kept), and writes the activity entry in the same transaction. Notes in a paged
  activity log. Edits carry `version` (a stale one is a `409`); stage moves do not. `ApplicationStore`
  → Firestore. Guests refused. **Zero LLM spend; PII: notes, salary, pasted posting — until
  deleted, erased with the account, exported.**
- `web-classic-look-buddy`: the web app keeps the product's classic look (Plus Jakarta Sans,
  azure, warm neutrals — the theme stays aliased to `@resumegraph/ui-tokens`) and draws origin/main's
  rail on the shadcn `Sidebar`. Adds **Avo**, an animated avocado buddy (inline SVG + CSS, no
  dependency) that waves on empty states and thinks, types and works during long waits. Visual
  only: no data, API or model change.
- `web-one-component-library`: one component library — the legacy `src/ui` adapters and
  hand-rolled equivalents (tabs, outside-click menus, toast queue, drop zone, icon lookup) give way
  to shadcn/Base UI, Tabler, sonner and `react-dropzone`; product pieces (`BrandMark`,
  `ScoreRing`, `Stepper`, `EmptyState`) move to `components/`; `src/ui` is deleted.
- `web-maintainability-foundations`: `api.ts` split by domain into `src/api/` behind the same
  import point, one class-name helper (`cn`), and zero lint warnings with the web lint target
  failing on any warning. First of four phases (then one component library, oversized screens
  split, CSS to utilities).
- `web-dead-code-cleanup`: removes what nothing uses — legacy components and CSS now drawn by
  shadcn, unused shadcn components and strings, `@dnd-kit/utilities` and the direct
  `@google-cloud/storage`, and `libs/ui-billing` (its `OrderSummary` moves into checkout).
  `billing-components-lib` (#52) must be rescoped before it is applied.
- `web-redesign`: the web app's whole interface rebuilt on **Tailwind v4 + shadcn/ui (Base UI)** from
  the owner's preset `b3dQRyNXeb` (Vega · Mauve · Sky · Inter/Geist · Tabler icons) — a new look,
  not the old one preserved. Shell on shadcn `Sidebar`; menus, dialogs, sheets, forms, toasts and
  empty states from the library; app-only shapes composed on the same theme. `src/ui`, the feature
  CSS and `@resumegraph/ui-billing` are removed. The resume builder (`@resumekit/react`) and the marketing
  site are out of scope; documents must render identically. Inserted before the tracker's remaining
  work so it is built on the new components. **Zero LLM spend; no PII.**
- `application-tracker`: the **Job search** sidebar group (above Workspace) opening with
  **Applications**; a **board** (six stage columns + a collapsed Closed column; drag by pointer,
  touch or keyboard with announcements, plus "Move to…") and a sortable **list**, search and an
  Archived view, all in the address; adding asks for role and company only; an **application page**
  with a stage stepper, "Close as…"/Reopen, and Overview · Notes · Posting tabs plus an At a glance
  rail. Optimistic moves roll back on refusal. `@dnd-kit` added. Every plan's catalog entry lists
  the tracker. Depends on #122. **Zero LLM spend.**
- `application-documents`: applications **link** resumes and letters (links live on the
  application; a link index answers the reverse). **Tailor from an application** (posting read
  server-side; metered as any run), **Track this application** from a tailored run (idempotent;
  copies role, company, posting server-side), a one-shot **import** of past tailored runs, letters
  inheriting their run's links, a company-and-stage chip on library cards, and the analysed posting
  on the Posting tab. **Mark as applied** records which resume and letter were sent (ids and a
  date — nothing rendered or stored). No file uploads: documents are the generated ones. Deleting a
  document unlinks it; deleting an application keeps documents.
  Depends on #124. **No new billable path.**

- `board-saved-column`: **Saved is the board's first column** again, so a job saved from the
  extension is on the board the moment it is saved. It shows the **five most recent** and a
  **Show all N saved** link to the list filtered to Saved; an empty Saved column points to the
  extension. **Closed folds to a strip** on a wide board, so the pipeline still fits at 1440px.
- `career-profile-plain-editor`: the career profile shows the record alone, at full width, with
  **no template or style panel** (it is never sent anyone). A plain header holds Add a resume and
  Save changes, and Delete as a trash button; adding a resume is a dialog that can always be closed.
- `resumekit-0-9-templates`: resumekit 0.9.1 and **ten new templates** — Frame, Halo, Reel,
  Fern, Balance, Passport, Block, Lab, Haven and Fold — each in the choosers with a thumbnail, a
  picker preview, and its description and screening lines in English and Spanish, and in the
  landing page gallery.

- `interview-schedule`: **interview rounds** (`InterviewRound` in code — never confused with the
  tailoring interview) with kind, instant + IANA zone, duration or due time, format, link,
  prep notes (no interviewers — rounds record the meeting, not the people), then status, reflection and thank-you; an Interviews tab; scheduling
  suggests (never sets) Interviewing; **`/calendar`** in Month · Week · Agenda, built in-house over
  `Intl`, with Join and **.ics / Google Calendar** export that carries no notes. Depends on #125.
  **Zero LLM spend.**
- `application-reminders`: **reminders** and five **rule-based suggestions** (follow up after 7
  quiet days, thank-you after a round, apply before a deadline, record an outcome, close out after
  30 days), dismissible per occasion; **Up next** atop Applications, Next steps per application, an
  attention count on the sidebar, reminders on the calendar. Landing becomes Applications when the
  account has an active application (modifies `app-shell`'s landing requirement). Depends on #126.
  **Zero LLM spend.**
- `job-search-insights`: an **Insights** view of Applications — funnel, response rate and median
  days to an answer, weekly activity against a goal, response by source, tailored vs untailored (only
  with ≥ 5 each, self-selection stated), salary per currency. Any rate under five cases is a count,
  never a percentage. Derived on read. Depends on #127. **Zero LLM spend.**
- `calendar-feed`: an opt-in, revocable **iCalendar subscription** — 256-bit token, hash stored,
  shown once, rotate/turn off, **Private** detail by default ("Interview" + time only), never notes
  or people; rate limited per token; the one route exempt from App Check. Depends on #126.
  **Zero LLM spend.**

- `developer-api-v1`: the platform API to sell — a **`/v1`** surface mounting the same handlers as
  the web app (one implementation, two front doors), authenticated by **scoped personal API keys**
  (256-bit, shown once, HMAC + pepper, revocable, ≤ 10 per account, managed only from a re-
  authenticated session). Deny-by-default scopes, **OpenAPI 3.1 generated from the Zod route
  table** with a CI breaking-change diff (the `release-versioning` D10 policy), RFC 9457 problem
  details, cursor pagination, strict input, ETag/If-Match, `Idempotency-Key`, per-key rate limits
  with `RateLimit` headers, request ids, no CORS — mapped control-by-control to the OWASP API Top 10.
  No billable endpoint in v1. **Paid plans only** (`pro`, and the retired `starter`; keys kept but
  refused while a subscription is lapsed) at **120 reads / 30 writes per minute per key**.
  Depends on #122 (tracker routes are mounted as they ship). **Zero LLM spend.**

## Cross-cutting (woven through, not a single change)

- **PII by default** — every change touching resume text or answers states its retention and
  delete impact (enforced by the `proposal` rule in `openspec/config.yaml`). The redesign keeps
  new listing surfaces **summary-only** — the resume library (#17) and cover-letter list (#18)
  return ids/roles/dates/status, never resume text, answers, or letter bodies — so a list never
  widens exposure; full text is fetched only when the owner opens one item. Retention/hard-delete
  for the saved resumes and the `cover_letters` collection is owned by `pii-retention-deletion`
  (#28). **A new store of account data is declared in `DATA_INVENTORY` first** — its retention,
  legal basis and fate on account deletion — or the API's tests and the deletion's eraser table
  refuse it.
- **Money** — the product charges for prepaid allowances and one-time credits, never for metered
  usage, so the cap is enforced _before_ the spend and there is no post-hoc event stream to report
  (`payments-checkout`, #25). The provider sits behind `PaymentPort` and reaches the domain only as
  a **normalized event**; provider plan identifiers are configuration, never catalog data, and
  checkout refuses to start when the provider's price differs from the advertised one. The system
  never becomes a processor of payment data: no instrument, no payer name, no payer contact — the
  buyer approves on the provider's own domain and the uid rides in the provider's `custom_id`.
- **Observability** — one distributed trace per interaction, joining the browser, the API request,
  the LangGraph node steps, each model call, and each Firestore operation, tagged `production` for
  main and `development` for every other deploy (`sentry-observability`, #24). Instrumentation is a
  decorator applied in the composition root and a framework-free `Tracer` port — never an import
  inside `libs/core` or `libs/agents`. The same PII rule binds it: no payloads, no free-text span
  attributes, no Session Replay, and the account uid as the only identifier transmitted.
- **Cost discipline** — one configuration per AI step in `libs/agents/src/lib/ai-steps.ts` (prompt,
  model, reasoning, effort, limit, fallback; no environment override), each chosen by a benchmark
  with a quality gate (`ai-cost-and-speed`, #180: Haiku 5.5 everywhere, Sonnet 5 for a last
  attempt), per-run cost attribution over every attempt, rate limiting, and prompt caching with
  breakpoints on the **system block** (system prompt + schema, shared by every user —
  `shared-prompt-cache`, #93) and, where a step reuses it, the resume
  (`llm-cost-optimization`, #11). The earlier "no caching — shared prefix below
  Opus's 4,096-token minimum" note was measured wrong: it holds for a _system-block_
  breakpoint (~1.4k tokens) but not for the full request prefix (~4.1k on the writer).
  Constraints the provider cannot enforce belong in field descriptions, not only in Zod —
  an unseen constraint is a retry, and a retry is a full-price call.
- **Clean architecture** — framework code only ever appears as adapters behind
  `domain-ports`; `libs/core` stays dependency-free.
