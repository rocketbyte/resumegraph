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

| #   | Change                   | Capabilities                         | Status |
| --- | ------------------------ | ------------------------------------ | ------ |
| 9   | `resume-ingestion`       | `resume-intake`, `job-intake`        | ✅     |
| 10  | `web-tailoring-flow`     | `tailoring-ux`                       | ✅     |
| 11  | `llm-cost-optimization`  | (modifies `domain-model`,            | ✅     |
|     |                          | `tailoring-pipeline`, `runs-api`)    |        |
| 12  | `deploy-readiness`       | (modifies `firebase-project`)        | ✅     |
| 13  | `web-auth-signin`        | (modifies `tailoring-ux`)            | ✅     |
| 14  | `pii-retention-deletion` | `data-retention`, `account-deletion` | ⬜     |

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
- `pii-retention-deletion`: retention TTL + hard-delete path across Firestore, Cloud Storage,
  and rendered artifacts. Ordered after the data-producing features exist; together with #8
  it forms the pre-launch safety gate.

## Phase 4 — Templates & export

| #   | Change                    | Capabilities                       | Status |
| --- | ------------------------- | ---------------------------------- | ------ |
| 15  | `template-gallery-export` | `template-rendering`, `pdf-export` | ⬜     |
| 16  | `latex-render-service`    | `latex-rendering`                  | ⬜     |

- `template-gallery-export`: ATS-vetted template gallery over the structured resume object;
  plain-PDF export via `@react-pdf/renderer` (real text layer, runs in a function).
  Template switching costs **zero LLM tokens** — pure data operation.
- `latex-render-service`: a **separately deployed, stateless** service (Tectonic /
  containerized TeX) producing an Overleaf-ready `.tex` project and a LaTeX-compiled PDF;
  guards the ATS LaTeX traps (ligatures, hyphenation); TTL on rendered artifacts.

## Capability & adapter ownership (overlap reconciliation)

Ports live once in `libs/core` (`domain-ports`, #2). Each adapter and shared helper has a
single owning change so features never overlap:

| Port / helper                                        | Owner (change #)             | Consumers                                                       |
| ---------------------------------------------------- | ---------------------------- | --------------------------------------------------------------- |
| `GUIDE` digest + `KnowledgeBase` rules               | `resume-knowledge-base` (3)  | `agent-pipeline` (5), `web-tailoring-flow` (10), templates (12) |
| `LlmPort` → Anthropic adapter + model-routing config | `runs-api` (6)               | injects into `agent-pipeline` (5)                               |
| model tiers (`writerModel`/`analystModel`)           | `agent-pipeline` (5)         | resolved by `runs-api` (6)                                      |
| `deriveQuestions(gap_report)` helper (no LLM)        | `agent-pipeline` (5)         | `runs-api` (6) builds the batched form                          |
| Firebase Admin init + emulators                      | `firebase-platform` (4)      | all server adapters                                             |
| `RunStore` → Firestore adapter                       | `runs-api` (6)               | uses Admin client from (4)                                      |
| `ResumeFileStore` → Cloud Storage adapter            | `resume-ingestion` (9)       | render/export (15, 16)                                          |
| `UsageMeter` → Stripe/Firestore adapter              | `usage-metering-billing` (8) | call site wired in `runs-api` (6)                               |

## Cross-cutting (woven through, not a single change)

- **PII by default** — every change touching resume text or answers states its retention and
  delete impact (enforced by the `proposal` rule in `openspec/config.yaml`).
- **Cost discipline** — model routing, three tiers, one per node (`extractorModel` Haiku /
  `analystModel` Sonnet / `writerModel` Sonnet, all env-overridable), per-run cost
  attribution, rate limiting, and prompt caching with the breakpoint on the **last user
  block** (`llm-cost-optimization`, #11). The earlier "no caching — shared prefix below
  Opus's 4,096-token minimum" note was measured wrong: it holds for a *system-block*
  breakpoint (~1.4k tokens) but not for the full request prefix (~4.1k on the writer).
  Constraints the provider cannot enforce belong in field descriptions, not only in Zod —
  an unseen constraint is a retry, and a retry is a full-price call.
- **Clean architecture** — framework code only ever appears as adapters behind
  `domain-ports`; `libs/core` stays dependency-free.
