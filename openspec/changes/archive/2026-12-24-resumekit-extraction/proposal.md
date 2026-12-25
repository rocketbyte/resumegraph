# resumekit-extraction

## Why

The resume builder (`libs/resume-templates`: about 30 templates, the editing kit, the YAML template
compiler, the static renderer and the PDF export bundle) is already a library in all but its
distribution. It has its own dependencies, imports no app, and is consumed through a `package.json`
`exports` map. Only this monorepo can use it, though. Anyone else who wants the templates needs our
whole stack, and the templates can only be iterated on inside a product repo they don't depend on.

Moving it to the public `rocketbyte/resumekit` repository (MIT) and publishing it to npm makes it
installable by anyone. resumegraph then consumes it like any other versioned dependency. For our own
work we keep the current loop: an edit in resumekit shows up in the running web app with no build
and no reinstall.

## What Changes

- **Two packages in `rocketbyte/resumekit`**, published under the `@resumekit` npm scope:
  - `@resumekit/schema`: the framework-free zod schemas the builder is typed against. These are the
    resume object, the template catalog and presentation overlay, the collections, resume dates and
    the locale enum. They move out of `libs/core`, and `zod` becomes a peer dependency.
  - `@resumekit/react`: today's `libs/resume-templates`, which covers the components, kit, CSS,
    fonts, the `./static` renderer and the `./export` standalone bundle. It depends on
    `@resumekit/schema`; `react` and `react-dom` are peer dependencies.
- **History is preserved.** Both packages are imported into resumekit with `git filter-repo`, so
  `git log`/`blame` survive the move.
- **The packages are built for distribution.** They ship as ESM-only builds with emitted `.d.ts`,
  an explicit `exports` map, `files` allow-listing, `sideEffects` declared for CSS, and the OFL
  font licenses shipped next to the fonts. Every pull request is checked with `publint` and
  `@arethetypeswrong/cli`. Releases are versioned with Changesets and published from GitHub Actions
  through npm trusted publishing (OIDC, provenance attached, no long-lived token).
- **resumegraph consumes the packages.**
  - `libs/core` depends on `@resumekit/schema` and re-exports it, so `apps/api`, `libs/agents` and
    every other `@cvgs/core` import keep compiling unchanged.
  - `apps/web` and `apps/marketing` import `@resumekit/react`.
  - `apps/api` copies the export bundle from the installed package instead of
    `libs/resume-templates/dist-export`.
  - Both packages are pinned to one exact version through a pnpm catalog.
  - `libs/resume-templates` is deleted.
- **Local development works without reinstalling.** Each package's `exports` has a namespaced
  `@resumekit/source` condition that points at `src/`. This condition is stripped from the published
  manifest through `publishConfig`. resumegraph's Vite, Vitest and TypeScript resolve that
  condition, so `pnpm dev:link` (which wraps `pnpm link` to the sibling checkout) gives live source
  and HMR across repositories. `pnpm dev:unlink` goes back to the registry version. CI refuses a
  committed `link:`.
- **Template authoring moves with the code.** The `template-author` agent,
  `docs/template-contract.md`, the gallery and the conformance and parity suites move to resumekit.
  resumegraph keeps the marketing gallery (`add-template-preview`) and the product-side checks.

## Non-goals

- A public template-authoring CLI. The YAML compiler stays an internal build step of resumekit.
- Changing any template's look, any schema's shape, or any stored data. This is a move, and the
  first published version renders byte-identically to the library it replaces.
- Non-React renderers (Vue, plain HTML) and CommonJS builds.
- Moving product-only schemas (runs, billing, users, jobs). Only what the builder imports moves.

## Capabilities

### New Capabilities

- `template-distribution`: the builder and its schemas are versioned public packages. This covers
  the packaging contract (exports, peers, files, types), the release and provenance process, the
  pinned consumption by resumegraph, and the linked local-development loop.

### Modified Capabilities

- `template-rendering`: the "template catalog is framework-free data" requirement now places the
  catalog in `@resumekit/schema` (still zod-only, still re-exported by `libs/core`) instead of
  `libs/core`.

## Impact

- **Owner:** this change introduces `template-distribution` and owns the `@resumekit/*` packages. No
  port or adapter is added or moved. The export bundle stays an opaque asset of `apps/api`.
- **Code (resumegraph):**
  - `libs/core/src/lib/{resume,template,collections,resume-dates}.ts` and `LocaleSchema` become
    re-exports.
  - `libs/resume-templates/` is removed.
  - `apps/web` and `apps/marketing` change their imports and CSS `@import`s.
  - `apps/api/package.json` changes the export asset path and drops the `build-export` dependency.
  - Lint gets `bannedExternalImports` for `@resumekit/react` outside web/marketing (and outside
    `/static` in marketing).
  - Also updated: `pnpm-workspace.yaml` (catalog), `tsconfig.base.json` (`customConditions`),
    `CLAUDE.md` (Resume templates and Nx boundaries), `.github/dependabot.yml` (a `@resumekit`
    group that allows 0.x minors).
- **Code (resumekit):** new pnpm workspace, `packages/schema`, `packages/react`, CI, the release
  workflow, Changesets, README/CONTRIBUTING, and `.claude/agents/template-author.md`.
- **Licensing:** code is MIT (the repository's existing LICENSE). Fonts stay under SIL OFL 1.1, and
  each font's license text ships in the package.
- **Infrastructure:** an npm organization `resumekit`, with a trusted publisher configured for
  `rocketbyte/resumekit`'s release workflow. Nothing changes in GCP or Firebase.
- **Cost:** none.
- **PII:** none. The packages contain types, components and fonts. They store, transmit and log
  nothing. Retention and deletion of resume content are unchanged, because they belong to
  resumegraph's stores. Test fixtures in the public repo must be synthetic (task 2.6).
- **LLM:** none.
