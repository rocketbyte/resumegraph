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
  app; `libs/core` imports nothing internal; `apps/web` → `libs/core` + `libs/ui-tokens`;
  `apps/marketing` → `libs/core` + `libs/ui-tokens`; `apps/api` → `libs/core` + `libs/agents`;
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

## Resume templates

- **Building or changing a resume template goes through the `template-author` agent**
  (`.claude/agents/template-author.md`). The contract it follows is
  `docs/template-contract.md`.
- Editing capabilities are shared components in `libs/resume-templates/src/kit/`, `collections/`
  and `rail/`. A template places and styles them, and never re-implements them.
  `templates/conformance.spec.tsx` runs over every registered template.

## Marketing template previews

- **Adding a résumé template to the landing page gallery — or fixing a panel — starts by
  reading `docs/marketing-template-previews.md`.** Invoke the `add-template-preview` skill.
  Do not begin from the templates' stylesheets: inferring the designs from selectors once
  produced four confident, wrong panels. **Work from a rendered PDF of the real template, and
  ask for one if it is missing.**
- The panels are **marketing-owned markup, not the real renderers**. `renderToStaticMarkup` of
  `libs/resume-templates` silently renders EMPTY résumés (`export/entry.spec.ts` records it),
  and `scope:marketing` may not depend on `scope:templates`. The accepted cost is drift: the
  _set_ of panels is asserted against `TEMPLATES` both ways, the _likeness_ is not — so a
  redesigned template needs its panel revisited by hand.
- **No carousel or animation library.** `render.spec.ts` asserts one byte-identical `<script>`
  per page so a single CSP hash covers them; a library fails that test and the CSP. Scrolling
  is CSS scroll-snap.
- Images of the templates, importing the real template CSS, and `dist-export/bundle.css` were
  each evaluated and rejected on measured weight. Do not re-propose them without new numbers.
