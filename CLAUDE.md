<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->

# cv-graph-stack — Project Guidelines

Product + full stack are defined in `openspec/config.yaml` (context). The ordered feature
index is `openspec/ROADMAP.md`. Read both before working on this repo.

## Branches: update from main before starting

- **Before starting any work on a branch, update it with `main`.** Run `git fetch origin`, then
  bring in `origin/main`: `git merge --ff-only origin/main` when the branch has nothing of its
  own, or `git merge origin/main` when it does. Don't rebase a branch that has been pushed.
- Stash uncommitted work first and reapply it afterwards. On a conflict, never discard either
  side quietly: resolve it, or keep the local work stashed and ask.
- A new branch starts from an up-to-date `origin/main`.
- The homelab stack (`tools/homelab.sh`) serves its own checkout (`~/workspace/resumegraph`), so
  update that checkout to the same branch before checking a change there.

## Spec-driven workflow (OpenSpec)

- All work is planned as an **OpenSpec change** under `openspec/changes/<name>/`
  (`proposal → design → specs → tasks`). Author and validate the change **before** writing
  implementation code. A change is "ready to build" only when
  `openspec validate <name> --strict` passes.

### Implementation order is mandatory

- **Every change MUST declare `order: <n>` in its `.openspec.yaml`.** `n` is the change's
  position in the global implementation sequence. This is how anyone (human or agent) knows
  what to build next without re-deriving dependencies.
- `openspec/ROADMAP.md` is the **single source of truth** for the sequence; the `order`
  values MUST match the ROADMAP. Numbers are contiguous and unique. When inserting a change
  between two others, renumber the affected changes and the ROADMAP together in the same edit.
- **Implement in ascending `order`.** A change MUST NOT be applied before every lower-order
  change it depends on is applied. When scaffolding a new change with `openspec new change`,
  immediately add its `order` and its ROADMAP row.

### No overlapped features — one owner per capability

- A **capability** (a `specs/<capability>/` folder) is INTRODUCED by exactly one change
  (an `## ADDED Requirements` delta). Two changes MUST NOT both `ADD` the same capability.
- If a later change alters an existing capability's behavior, it uses a
  `## MODIFIED Requirements` delta against that capability's spec — never a second `ADDED`.
- If a new change **overlaps** an existing one (shares a capability, a port adapter, an
  endpoint, or a data model), reconcile it _before_ authoring: assign single ownership, then
  express the change as `MODIFIED`/`REMOVED` deltas or amend the earlier change. Update the
  ROADMAP `order`/dependencies in the same pass. Do not leave two changes describing the
  same behavior.
- **Adapter ownership:** ports are defined once in `libs/core` (`domain-ports`). Each adapter
  that implements a port (Firestore `RunStore`, Anthropic `LlmPort`, Stripe `UsageMeter`,
  Cloud Storage `ResumeFileStore`) is implemented by exactly one change; name that owner in
  the change proposal's **Impact** section.

## Architecture rules

- **Clean architecture.** `libs/core` is framework-free (only `zod`): domain schemas, the
  `GUIDE` constant, and ports. Framework code (Firebase, Anthropic/LangChain, Stripe) appears
  ONLY as adapters behind those ports. Use-cases and the graph depend on interfaces, never SDKs.
- **Nx boundaries.** Enforced by tags (`scope:*`, `type:app|lib`): no app imports another
  app; `libs/core` imports nothing internal but `@resumekit/schema` (zod only), which it
  re-exports; `apps/web` → `libs/core` + `libs/ui-tokens` + `@resumekit/react`;
  `apps/marketing` → `libs/core` + `libs/ui-tokens` + `@resumekit/static` (build time only);
  `apps/api` → `libs/core` + `libs/agents` (the PDF bundle as an asset, never an import);
  `libs/agents` → `libs/core`; `libs/ui-tokens` (`scope:design`) → nothing (CSS only).
- **Zod is the single source of truth**; TS types are `z.infer`red. The same schema validates
  API I/O, constrains LLM structured output, and types the UI.
- **PII by default.** Resume text and interview answers are personal data. Any change that
  touches them states its retention + delete impact in the proposal. This binds observability
  too: no payloads in traces or error reports, span attributes are scalars bounded in length,
  and the account uid is the only identifier that leaves the runtime (`sentry-observability`).
- **Observability is a decorator, never an import.** Instrumentation is applied in the
  composition root (`apps/api/src/telemetry.ts`) around dependencies that are already being
  chosen there — adapters are not edited, and `libs/core`/`libs/agents` never import an
  observability SDK. Pipeline code reports step boundaries through the framework-free `Tracer`
  port, which defaults to `noopTracer`, so an unwired tracer is the same code path minus the
  recording rather than a second, untested one.
- **Metering gate.** No billable LLM endpoint is publicly reachable before
  `usage-metering-billing` is applied.

## Errors, reporting and retries

Full reference: `apps/api/README.md` ("Errors and Sentry", "Failed processes and retry").

- **Every failure reaches Sentry.** A route that handles a failure instead of throwing it — an
  error response, an SSE `error` event, a refund — calls
  `deps.reportFailure(error, { process, step?, subjectId?, ownerId?, retry? })`
  (`apps/api/src/failures.ts`). Never `console.error` alone, never `.catch(() => undefined)`: a
  failed follow-up write is reported too.
- **Expected outcomes are an allowlist** (`EXPECTED_OUTCOMES` in `failures.ts`). A new error class
  is a failure until someone deliberately adds it there. Do not silence an error by making it
  extend `DomainError`.
- **`onError` in `app.ts` owns every thrown error's status.** A new error class gets an explicit
  branch; error responses include `reference` when a report was made.
- **A retryable process passes `retry`** (`server` | `resend` | `provider`) so the failure is also
  recorded in `process_failures`. A new retryable process is added to `FailureProcessSchema`
  (`libs/core/src/lib/failure.ts`) and gets a row in the README's retry table.
- **Failure records never hold content** — ids, codes, counts, timestamps only; never an error
  message, a request body, an answer or model output.
- **A process that can be retried by the server resolves its failures on success**
  (`deps.resolveFailure(owner, subjectId, process)`), as `run.analyze`, `run.write` and
  `export.pdf` do.

## API protection

- **Bodies are bounded before they are read** (`app.ts`): 1 MB by default. A new route that
  accepts a file joins `UPLOAD_ROUTES`; nothing else raises the limit.
- **Costly work that draws no allowance is rate limited per account**
  (`await deps.rateLimit(owner, work)` right after the owner resolves; `metering/rate-limit.ts`).
  A new route that extracts, renders, or re-runs a model call on an allowance already spent
  needs a limit. Billable LLM work still goes through the allowance (metering gate).
- **Never trust an identity from a header outside dev.** The dev resolver and the memory store
  are refused in a deployed runtime (`deployedMisconfiguration` in `composition.ts`); do not add
  another path around it.

## Model calls

- **One configuration file** (`libs/agents/src/lib/ai-steps.ts`): every step's prompt, model,
  reasoning, effort, output limit, fallback and correction messages. Nothing else decides them, not
  even an environment variable. `pnpm nx run api:ai-prompts` prints what each step sends (free).
- **One adapter** (`apps/api/src/adapters/anthropic-llm.ts`). It uses native structured outputs
  (`method: 'jsonSchema'`), parses the raw response itself, and **sends `thinking` and `effort`
  explicitly** — a model's default must never decide whether a node pays for reasoning tokens.
- **The third attempt, and any refusal, goes to the step's fallback model.** A truncated response is
  not repeated (`LlmIncompleteOutputError`).
- **A streamed step that starts again sends `restart`**, and the app clears the draft it showed.
- **Cache breakpoints: system block, and the resume where the step sets `cacheInput`.** Keep
  prompts' system text and schemas byte-stable — no dates, ids or per-user text above the
  resume — or every user's cache entry misses. Verify cache changes with `count_tokens` and a
  live read of `cache_read_input_tokens`, not by reading code.
- **Changing a prompt, model, effort or reasoning trades quality for cost.** Run the benchmark first
  (`docs/ai-benchmark/README.md`) and keep the change only if its step passes the gate. It is paid:
  the owner approves the budget. What was tried and rejected is in `docs/ai-efficiency.md`.

## Spelling: "resume", never "résumé"

- **Always write `resume` / `resumes` / `Resume` — never `résumé` (or `resumé`)**, everywhere:
  UI copy and `messages/*.json`, marketing, code comments, tests, OpenSpec artifacts, commit
  messages and PR text. The product is "Resume Graph"; one spelling across the product.
- Spanish copy says "currículum", not either English spelling.
- The only accented occurrences allowed are the guard in `apps/marketing/src/render.spec.ts` that
  fails a page containing `/résumé/i`.

## Checking your work

- `pnpm nx run-many -t test,typecheck,lint -p core agents api web` and `pnpm nx format:check`.
- **`nx typecheck web` does not cover spec files.** After changing a type the web tests use
  (e.g. `TailorClient`), also run `pnpm exec tsc -b apps/web/tsconfig.spec.json`.
- Anything that calls the real model spends money — get approval first.

## Writing tests

The suite is deliberately small (`web-behaviour-tests`, #135): a test exists to catch a defect a user
or the business would notice, and must survive a refactor that keeps behaviour. Before adding one,
ask "what user-visible failure does this catch that no existing test does?" — if there is no answer,
don't write it.

- **Test behaviour, not construction.** Drive a screen the way a user does (roles, labels, text) and
  assert what they see or the request it sends. Never assert class names, `data-*` styling hooks,
  DOM nesting, CSS or source text read from disk, render counts, or a component's internal state.
- **One screen, a few tests:** its main path, its main failure, and the rules it owns (money,
  permissions, saving, privacy). Not one test per wording, per variant, or per edge of the same rule.
- **Unit tests only for modules with real rules** — pricing and billing state, PII scrubbing,
  security headers, parsing, scheduling/time zones, conflict handling, catalog consistency. A
  formatting helper, a one-line mapper, or a hook used by one screen is covered through that screen.
- **Don't test dependencies.** shadcn/Base UI (Escape, arrow keys, focus return, portals), sonner,
  react-dropzone and `@resumekit/react` (rendering, pagination, editing kit DOM) have their own
  suites. A thin wrapper over a library component gets no spec of its own.
- **Don't test copy or styling.** No assertions that text is short, avoids words, or is emphasised;
  no layout or theme-token checks. Visual changes are verified by looking, not by a test.
- **Fake at the boundary, not inside.** Screens take injected clients (`client`, `resumes`, …);
  pass a small fake. Use `vi.mock` only for what cannot be injected (payment provider SDK,
  Firebase). Never mock a module of our own to reach into a component.
- **No duplicates.** If a route test already proves it, a component test of the same thing is
  removed, and vice versa — keep the one closest to the user.
- **A bug fix may add one regression test** at the level the user hit it, only when the existing
  tests could not have caught it.
- When the user says not to add tests for a change, add none.

## Resume templates (resumekit)

- **The resume builder is a separate, public package**: `@resumekit/react` (templates, editing
  kit, paginator), `@resumekit/schema` (resume, catalog, presentation overlay),
  `@resumekit/static` (build-time render, marketing) and `@resumekit/export` (PDF bundle, api), from [rocketbyte/resumekit](https://github.com/rocketbyte/resumekit). Template work
  happens there, through its `template-author` agent and `docs/template-contract.md`. This repo
  never edits the builder; it pins it. Read `docs/resumekit.md`.
- **One exact version, from the catalog** in `pnpm-workspace.yaml`. The four packages move together;
  upgrading is changing that version (then `pnpm install`) in its own PR.
- **Working on a template from this repo**: `pnpm dev:link` (sibling `../resumekit`, or
  `RESUMEKIT_DIR`) → edits there reach `nx serve web` live, no build, no reinstall.
  `pnpm dev` in the checkout rebuilds `/static` and the PDF bundle on save. `pnpm dev:unlink`
  before committing the lockfile; the pre-commit hook and CI refuse a committed link.
- `libs/core` re-exports `@resumekit/schema`; import resume types from `@resumegraph/core` as before.
  `CoverLetterSchema` (the writer's structured output) stays in core; the package only knows a
  letter's shape (`Letter`).

## Marketing template previews

- **Adding a resume template to the landing page gallery — or fixing a panel — starts by reading
  `docs/marketing-template-previews.md`.** Invoke the `add-template-preview` skill.
- **A panel is the template itself** (#113): its read-only page, server-rendered at build time by
  `@resumekit/static` and styled by the templates' own pruned CSS
  (`src/papers.css`). A panel that looks wrong is a template that looks wrong — fix the template
  in resumekit. Its `static/parity.spec.tsx` holds the static render to the browser's.
- Marketing may import **only** `@resumekit/static` (lint). Papers are rendered in
  picture mode: inert links, headings as `div[data-h]`, no editor attributes. A `site.css` rule
  that reaches into a paper fails `render.spec.ts`.
- **No carousel or animation library.** `render.spec.ts` asserts one byte-identical `<script>`
  per page so a single CSP hash covers them. Scrolling is CSS scroll-snap.
