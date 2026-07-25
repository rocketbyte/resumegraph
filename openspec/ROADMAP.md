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

Legend: ✅ authored (proposal→design→specs→tasks, `--strict` valid) · ✍️ proposal drafted · ⬜ planned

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
  creates a run; Stripe metered billing + plan limits. **This is the launch gate.**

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
depend on retention (#21) or templates (#22-23).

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
  sign-out, a signposted delete-account entry that routes to #21). Reads existing endpoints only.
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
  `cover_letters` collection is added to #21.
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
  wave it re-skins (#14–#18) and before retention (#21), which it does not touch.

## Phase 3.6 — Reusing what the candidate already gave us

| #   | Change                  | Capabilities                                       | Status |
| --- | ----------------------- | -------------------------------------------------- | ------ |
| 20  | `resume-source-library` | `resume-source-library` (modifies `resume-intake`, | ✅     |
|     |                         | `tailoring-ux`)                                    |        |

- `resume-source-library`: intake stores every original upload and then never reads it back — the
  `resume_ref` it returns is discarded by the client, so a returning candidate re-uploads the same
  CV for every job. This change records each provided resume as an owner-scoped **source entry**
  (filename, content type, date, storage ref — **no** resume text), lists the three most recent,
  and lets a new tailoring start from one instead of a fresh upload. The intake panel's paste-text
  fallback is removed in the same pass: it was the one input path that produced nothing reusable.
  Reuse re-reads the stored blob and re-extracts locally with `unpdf` — **zero LLM spend change**,
  and no second copy of the resume text anywhere. Ordered before retention so #21 is authored
  against the new collection rather than retrofitted.

## Phase 4 — Retention & safety gate

| #   | Change                   | Capabilities                         | Status |
| --- | ------------------------ | ------------------------------------ | ------ |
| 21  | `pii-retention-deletion` | `data-retention`, `account-deletion` | ⬜     |

- `pii-retention-deletion`: retention TTL + hard-delete path across Firestore (runs, **resume
  library**, **`resume_sources`**, **`cover_letters`**), Cloud Storage — including the
  `resumes/{owner}/…` originals that `resume_sources` rows reference, deleted together with those
  rows — and rendered artifacts, plus the account-deletion flow the Preferences danger zone (#16)
  routes to. Ordered after the data-producing features exist — now including the redesign's saved
  resumes, the source-resume library, and cover letters; together with #8 it forms the pre-launch
  safety gate.

## Phase 5 — Templates & export

| #   | Change                    | Capabilities                       | Status |
| --- | ------------------------- | ---------------------------------- | ------ |
| 22  | `template-gallery-export` | `template-rendering`, `pdf-export` | ⬜     |
| 23  | `latex-render-service`    | `latex-rendering`                  | ⬜     |

- `template-gallery-export`: ATS-vetted template gallery over the structured resume object;
  plain-PDF export via `@react-pdf/renderer` (real text layer, runs in a function).
  Template switching costs **zero LLM tokens** — pure data operation.
- `latex-render-service`: a **separately deployed, stateless** service (Tectonic /
  containerized TeX) producing an Overleaf-ready `.tex` project and a LaTeX-compiled PDF;
  guards the ATS LaTeX traps (ligatures, hyphenation); TTL on rendered artifacts.

## Capability & adapter ownership (overlap reconciliation)

Ports live once in `libs/core` (`domain-ports`, #2). Each adapter and shared helper has a
single owning change so features never overlap:

| Port / helper                                        | Owner (change #)               | Consumers                                                                                                     |
| ---------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `GUIDE` digest + `KnowledgeBase` rules               | `resume-knowledge-base` (3)    | `agent-pipeline` (5), `web-tailoring-flow` (10), `cover-letter-generation` (18), templates (22)               |
| `LlmPort` → Anthropic adapter + model-routing config | `runs-api` (6)                 | injects into `agent-pipeline` (5), reused by `cover-letter-generation` (18)                                   |
| model tiers (`writerModel`/`analystModel`)           | `agent-pipeline` (5)           | resolved by `runs-api` (6)                                                                                    |
| `deriveQuestions(gap_report)` helper (no LLM)        | `agent-pipeline` (5)           | `runs-api` (6) builds the batched form                                                                        |
| Firebase Admin init + emulators                      | `firebase-platform` (4)        | all server adapters                                                                                           |
| `RunStore` → Firestore adapter (`+ listByOwner`)     | `runs-api` (6)                 | `listByOwner` added by `web-resume-workspace` (17)                                                            |
| `ResumeFileStore` → Cloud Storage adapter            | `resume-ingestion` (9)         | read back by `resume-source-library` (20); render/export (22, 23)                                             |
| `SourceResumeStore` → Firestore adapter              | `resume-source-library` (20)   | port in `libs/core`; retention added to (21)                                                                  |
| `CoverLetterStore` → Firestore adapter               | `cover-letter-generation` (18) | port in `libs/core`; retention added to (21)                                                                  |
| `design-system` tokens + primitives                  | `web-design-system` (14)       | `web-auth-experience` (15), `web-app-shell` (16), `web-resume-workspace` (17), `cover-letter-generation` (18) |
| `UsageMeter` → Stripe/Firestore adapter              | `usage-metering-billing` (8)   | call sites in `runs-api` (6) and `cover-letter-generation` (18)                                               |

## Cross-cutting (woven through, not a single change)

- **PII by default** — every change touching resume text or answers states its retention and
  delete impact (enforced by the `proposal` rule in `openspec/config.yaml`). The redesign keeps
  new listing surfaces **summary-only** — the resume library (#17) and cover-letter list (#18)
  return ids/roles/dates/status, never resume text, answers, or letter bodies — so a list never
  widens exposure; full text is fetched only when the owner opens one item. Retention/hard-delete
  for the saved resumes and the `cover_letters` collection is owned by `pii-retention-deletion`
  (#21).
- **Cost discipline** — model routing, three tiers, one per node (`extractorModel` Haiku /
  `analystModel` Sonnet / `writerModel` Sonnet, all env-overridable), per-run cost
  attribution, rate limiting, and prompt caching with the breakpoint on the **last user
  block** (`llm-cost-optimization`, #11). The earlier "no caching — shared prefix below
  Opus's 4,096-token minimum" note was measured wrong: it holds for a _system-block_
  breakpoint (~1.4k tokens) but not for the full request prefix (~4.1k on the writer).
  Constraints the provider cannot enforce belong in field descriptions, not only in Zod —
  an unseen constraint is a retry, and a retry is a full-price call.
- **Clean architecture** — framework code only ever appears as adapters behind
  `domain-ports`; `libs/core` stays dependency-free.
