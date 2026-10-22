# resumekit-extraction — design

## Context

`libs/resume-templates` (`@cvgs/resume-templates`) depends on one internal thing, `@cvgs/core`. It
uses 134 imports from core, and every one of them resolves to five zod-only modules:
`resume.ts`, `template.ts`, `collections.ts`, `resume-dates.ts` and `LocaleSchema` in `user.ts`. The
library has three consumers, each using a different surface:

| Consumer         | Uses                                                                 |
| ---------------- | -------------------------------------------------------------------- |
| `apps/web`       | source: components, `document.css`, `fonts.css`                      |
| `apps/marketing` | `./static` (prebuilt SSR module) and `./static/*.css`, at build time |
| `apps/api`       | `dist-export/` copied in as an opaque asset for PDF rendering        |

A package that depends on a private package can't be published, so the schemas have to move with
the builder.

## Decisions

### 1. Two packages, one repo, one version

```
resumekit/
  packages/schema/   @resumekit/schema   zod schemas + template catalog
  packages/react/    @resumekit/react    components, kit, css, fonts, static, export
  gallery/           private dev app (today's gallery/)
  .changeset/
```

We split the schema from React because the API and `libs/agents` validate resumes with the schema
and should never install React. We don't split further (kit vs. templates vs. static), because no
consumer needs a smaller piece yet, and each extra package is one more version to keep aligned.

Changesets runs in **fixed** mode, so both packages always carry the same version. Then "resumekit
0.4.2" means one thing, and resumegraph pins a single number.

**Alternative rejected:** one unscoped `resumekit` package with subpath exports. Every consumer of
the schema would pull React's peer warnings and the 1.5 MB of fonts.

### 2. Plain pnpm workspace in resumekit, not Nx

Two packages don't need a task graph. `pnpm -r --filter` plus a few `package.json` scripts is enough
for outside contributors to understand without learning Nx. Tool versions (TypeScript, Vite,
Vitest, React, zod) match resumegraph's so the two repos type-check alike.

### 3. Build output

| Package  | Tool                                               | Output                                                                             |
| -------- | -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `schema` | `tsc -p tsconfig.build.json`                       | `dist/**/*.js` + `.d.ts` + declaration maps, ESM                                   |
| `react`  | `tsc -b tsconfig.lib.json` (unbundled, see §10)    | `dist/**/*.js` + `.d.ts`, one module per source file; every import left as written |
| `react`  | existing `vite.static.config` + `build-static-css` | `dist/static/static.mjs`, `dist/static/*.css`                                      |
| `react`  | existing `vite.export.config`                      | `dist/export/` (IIFE, React and fonts inlined; unchanged)                          |
| `react`  | copy                                               | `dist/document.css`, `dist/fonts.css`, `dist/fonts/*.woff2` + `OFL-*.txt`          |

- **ESM-only.** Every consumer (Vite, Node 22) loads ESM, and dual CJS/ESM risks the
  dual-package hazard with zod schema identity.
- **`preserveModules`** keeps tree-shaking per file, so a consumer that imports one template does
  not pull the other 29.
- Generated files (`<Id>Document.tsx`, `entries.tsx`) stay committed, and `check-templates` stays in
  CI. A build never depends on running the generator first.
- **Declaration maps plus shipped `src/`.** "Go to definition" from resumegraph lands on real
  source even when the package is installed from npm.

### 4. The `package.json` contract

The development manifest (`packages/react/package.json`, abbreviated) looks like this:

```jsonc
{
  "name": "@resumekit/react",
  "version": "0.1.0",
  "type": "module",
  "sideEffects": ["**/*.css"],
  "files": ["dist", "src", "!src/**/*.spec.*", "!src/test-setup.ts"],
  "exports": {
    ".": {
      "@resumekit/source": "./src/index.ts",
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js",
    },
    "./static": {
      "@resumekit/source": "./src/static/api.ts",
      "types": "./dist/static/api.d.ts",
      "default": "./dist/static/static.mjs",
    },
    "./export/*": "./dist/export/*",
    "./document.css": "./dist/document.css",
    "./fonts.css": "./dist/fonts.css",
    "./static.css": "./dist/static/templates.css",
    "./static/*.css": "./dist/static/templates/*.css",
    "./package.json": "./package.json",
  },
  "publishConfig": {
    "access": "public",
    "exports": {/* same map, without the @resumekit/source conditions */},
  },
  "peerDependencies": { "react": "^19.0.0", "react-dom": "^19.0.0" },
  "dependencies": { "@resumekit/schema": "workspace:^", "@dnd-kit/core": "…" },
  "engines": { "node": ">=22" },
}
```

The rules behind it:

- **Peers, not dependencies, for anything whose identity matters.** If `react` were installed twice,
  hooks would break. If `zod` were installed twice, `instanceof ZodError` and schema brands would
  fail across the boundary. So `react` and `react-dom` are peers of `react`, and `zod` is a peer of
  `schema`. They stay devDependencies too, for tests.
- **`publishConfig.exports` replaces `exports` at pack time** (pnpm). The published manifest never
  advertises a condition that points at files consumers can't build. `src/` ships only for
  declaration maps.
- **Condition order matters.** `@resumekit/source` comes first, then `types`, then `default`. Its
  name is namespaced, so a consumer's unrelated `development`/`source` condition can never select
  it.
- **CSS is reached only through named `exports`.** That keeps a deep import into `dist/` from
  becoming a public API.
- **`workspace:^` between the packages.** pnpm rewrites it to `^x.y.z` on publish.

### 5. Release process

- **Changesets.** Every PR that changes a package adds a changeset. The Changesets Action keeps a
  "Version packages" PR open. Merging that PR publishes.
- **npm trusted publishing (OIDC).** The release job has `id-token: write`, and npm trusts
  `rocketbyte/resumekit` / `release.yml`. That removes the `NPM_TOKEN` secret and attaches
  provenance automatically.
- **SemVer, starting at 0.x.** Breaking changes bump the minor until 1.0. These count as breaking:
  a schema change that rejects previously valid data, a removed template id, a renamed export, a
  CSS class rename that a consumer's stylesheet could rely on, or a raised peer range. A visual
  change to a template is a minor, and its changeset says which templates changed.
- **CI on every PR:**
  - `typecheck`, `lint`, `test` (conformance, parity, pagination)
  - `check-templates`
  - `build`
  - `publint --strict`
  - `attw --pack --profile esm-only`
  - an `npm pack --dry-run` file-list snapshot, so a stray file or a missing font fails review
  - a size budget on `dist/index.js`

### 6. Consumption by resumegraph

- **pnpm catalog.** `pnpm-workspace.yaml` defines `catalog: { '@resumekit/schema': 0.1.0,
'@resumekit/react': 0.1.0 }`, and every consumer writes `"catalog:"`. Exact pins mean the SPA, the
  API and the marketing build can't disagree on the template catalog. This is the invariant
  `release-versioning` guards.
- **`libs/core` re-exports.** `libs/core/src/lib/template.ts` and the others become
  `export * from '@resumekit/schema'` (narrowed to the same names). Core stays "framework-free, only
  zod": the schema package is zod-only, and lint keeps it that way in resumekit.
- **Nx boundaries.** `@nx/enforce-module-boundaries` `bannedExternalImports` bans `@resumekit/react`
  for every project except `scope:web` and `scope:marketing`, and limits marketing to
  `@resumekit/react/static*`. That's the same rule the lint enforces today for
  `@cvgs/resume-templates`.
- **API export asset.** `apps/api` adds `@resumekit/react` as a devDependency (build input only) and
  takes its asset glob from `node_modules/@resumekit/react/dist/export`. The runtime still never
  imports the package.
- **Dependabot.** Add a `@resumekit/*` group that is allowed 0.x minors. Under SemVer 0.x a minor is
  the "major", so this is an explicit opt-in that the main group's no-majors rule wouldn't give.

### 7. Linked local development

Goal: edit `../resumekit/packages/react/src/...` and see it in `nx serve web` with HMR and correct
types, with no build, no `pnpm install` and no committed change.

1. **Resolution.** `apps/web` and `apps/marketing` Vite/Vitest configs set
   `resolve.conditions: ['@resumekit/source', ...defaultClientConditions]`, and `tsconfig.base.json`
   sets `"customConditions": ["@resumekit/source"]`. These stay on permanently. A registry install
   has no such condition (stripped by `publishConfig`), so it resolves `dist`. A linked checkout
   has it, so it resolves `src`.
2. **Linking.** `pnpm dev:link` runs `pnpm link ../resumekit/packages/schema
../resumekit/packages/react` (the path is overridable with `RESUMEKIT_DIR`). `pnpm dev:unlink`
   reverts it and reinstalls from the lockfile. Task 3.1 must confirm how pnpm 10 records the link
   (an override in `pnpm-workspace.yaml` or a lockfile entry). Both scripts handle it, and the CI
   guard checks it.
3. **One copy of React and zod.** A linked package resolves bare imports from its own real path, so
   it would find `resumekit/node_modules/react`. Vite's `resolve.dedupe: ['react', 'react-dom',
'zod']` forces the consumer's copies. For type identity, the same libraries are pinned to the same
   versions in both repos.
4. **Vite fs access.** `server.fs.allow` adds `searchForWorkspaceRoot(cwd)` and, when set,
   `RESUMEKIT_DIR`, so linked source outside the repo can be served.
5. **Guard.** CI fails if `pnpm-lock.yaml` or `pnpm-workspace.yaml` contains `link:` for
   `@resumekit/*`. A pre-commit hook gives the same message locally.

The exception is the PDF export bundle and `./static`, which are prebuilt artifacts. While linked,
`pnpm --dir ../resumekit dev` runs the two Vite builds in `--watch`. The API's dev-mode mtime reload
in `assets.ts` already picks up a rebuilt bundle.

**Alternatives rejected:**

- **`file:` dependencies or `npm link` by hand.** These copy or global-link, need reinstalls, and
  drift.
- **A `paths` alias in `tsconfig.base.json` to `../resumekit`.** Production builds would silently
  read source from another repo.
- **Adding resumekit to `pnpm-workspace.yaml` permanently.** It couples the repos and breaks CI,
  where the sibling doesn't exist.
- **`yalc`.** That's a publish-and-copy loop: no HMR, and a build per edit.

### 8. Moving the code, with history

```sh
git clone resumegraph /tmp/rg-extract && cd /tmp/rg-extract
git filter-repo \
  --path libs/resume-templates/ \
  --path libs/core/src/lib/resume.ts --path libs/core/src/lib/resume.spec.ts \
  --path libs/core/src/lib/template.ts --path libs/core/src/lib/template.spec.ts \
  --path libs/core/src/lib/collections.ts --path libs/core/src/lib/collections.spec.ts \
  --path libs/core/src/lib/resume-dates.ts --path libs/core/src/lib/resume-dates.spec.ts \
  --path-rename libs/resume-templates/:packages/react/ \
  --path-rename libs/core/src/lib/:packages/schema/src/
# then in resumekit: git pull --allow-unrelated-histories /tmp/rg-extract main
```

`LocaleSchema` is copied into `packages/schema/src/locale.ts`, and `user.ts` re-imports it. That's
three lines, so carrying `user.ts`'s history isn't worth it.

Before the first push, the history is scanned for anything not meant to be public: fixtures with
real resume content, internal URLs, keys (`gitleaks detect`). If anything turns up, it's removed
with `filter-repo` before the push. Once pushed, it's public.

### 9. Order of rollout

1. **resumekit `0.1.0`.** The packages build, CI is green, and the release is published.
2. **resumegraph.** Swap to `catalog:` `0.1.0`, delete `libs/resume-templates`, and run the full
   checks (`run-many -t test,typecheck,lint`, `tsc -b apps/web/tsconfig.spec.json`, marketing
   `render.spec`, the API export integration spec). Prove a PDF export locally. Compare the
   marketing build's papers byte-for-byte against `main`.
3. **Production deploy** through the normal release. Rollback is the previous release, which still
   contains the in-repo library.

Steps 1 and 2 land in separate repos. Step 2 is one PR, so resumegraph never sits half-migrated.

## Risks

- **Template iteration gets slower for product work.** A template fix now needs a resumekit
  release before it ships. The linked loop removes this for development. Shipping it costs one
  Changesets PR, and a `0.x.y-next` snapshot (`changeset version --snapshot`) can unblock urgent
  work.
- **The catalog is now public contract.** Adding a template id changes `TemplateIdSchema`. Old
  clients are fine, because the catalog only grows. Removing one is a breaking release, and the
  existing "disabling a template doesn't restyle documents" requirement still governs product-side
  removal.
- **Peer mismatch in third-party installs.** React 19 and zod 4 are required, and the README states
  it. An older consumer gets a peer warning, not a silent break.
- **Public history.** Mitigated by the scan in §8, which runs before the first push.

## 10. As built (resumekit `feat/initial-packages`)

Where the build differed from the plan above, and why:

- **More moved than the first count.** Multi-line imports hid four more modules. `library.ts` and
  `export-contract.ts` moved whole, with history. The builder only needs the _shape_ of a letter,
  so `@resumekit/schema` has a plain `Letter` interface and `CoverLetterSchema` stays in core. It
  is the writer's structured-output schema, and its bytes are part of the prompt-cache prefix.
  `export-contract.ts` types its letter as `Letter`. Core's `CoverLetter` is a superset, so it
  stays assignable. `resume-text.ts` stays in core because it depends on `tailoring`. The two
  `renderText` tests in `collections.spec.ts` stay in resumegraph (task 4.2).
- **`tsc`, not Vite library mode, for `@resumekit/react`.** Source uses only plain CSS and JSON
  imports. An unbundled `tsc` emit keeps one module per file and leaves `import './x.css'` for the
  consumer's bundler, which is exactly how `apps/web` consumed source. `scripts/copy-assets.ts`
  copies CSS, fonts and OFL texts. It also strips those CSS imports from the emitted `.d.ts`
  files, because attw flagged them as unresolvable for a TypeScript consumer.
- **Layout:** `dist/static/` (the SSR module and pruned CSS) and `dist/export-bundle/` (the PDF
  IIFE, global renamed `ResumekitExport`). `apps/api` copies `node_modules/@resumekit/react/dist/export-bundle`.
  The page globals (`__CVGS_EXPORT__`, `#cvgs-export-root`) are unchanged, so the API's renderer
  needs no change.
- **Published files:** `dist` plus `src/**/*.ts(x)` only, for declaration maps. No source fonts,
  YAML, specs, compiler or export entry. The react tarball is ~3.3 MB, mostly the self-contained
  export bundle (React and fonts inlined).
- **No `provenance` in `publishConfig`.** Trusted publishing attaches provenance itself, and the
  flag would make the one manual `0.1.0` publish fail outside CI.
- **History.** Built from `origin/main` with `--paths-from-file`. That includes earlier paths
  under `apps/web/src/features/template/`, so `--follow` reaches the files' first commits. A real
  phone number in old fixtures is replaced in every commit, and lines linking private Claude Code
  sessions are dropped from commit messages. The author email is kept, as the owner chose.
  gitleaks finds nothing.
- **Template reference images stay private.** `docs/template-references/` documents that some
  designs' images need their license checked before redistribution, and twenty have no recorded
  origin. The public contract asks for a reference with each pull request instead.
- **Lint** uses typescript-eslint, react and react-hooks, plus the same jsx-a11y subset as Nx's
  React preset, so the move changes no rule the code was written against. `@resumekit/schema`
  has a lint rule allowing only `zod` and relative imports.
- **Verified:**
  - `format:check`, `lint`, `check-templates`, `typecheck`, `build`
  - tests: 236 (schema) + 1,341 (react)
  - `publint --strict` and `attw` on the `pnpm pack` tarballs
  - the tarballs installed into a blank Vite app: `vite build` succeeds, `renderStatic` runs in
    Node, and `dist/export-bundle` is present
- **release-please replaces Changesets** (resumekit #3), so versioning is automatic.
  - Conventional Commit PR titles (checked in CI, squash-merged) drive one release PR with both
    packages linked to one version.
  - Merging that PR tags, creates the GitHub releases, and publishes: `pnpm pack`, then
    `npm publish` with trusted publishing.
  - It needs the organization to allow GitHub Actions to create pull requests.

## 11. As built (resumegraph `feat/resumekit-extraction`)

- **Linking is `link:` overrides plus one shared copy of each peer.**
  - `pnpm dev:link` (`tools/resumekit/link.mjs`) adds two `link:` overrides under a marker and
    reinstalls. It then points the checkout's own `zod`, `react`, `react-dom` and their
    `@types` at this workspace's copies.
  - Measured: without the shared copies, every project's typecheck runs out of memory comparing
    two copies of zod's types.
  - `dev:unlink` restores `pnpm-workspace.yaml`, the lockfile (byte-for-byte, verified) and the
    checkout. CI runs `link.mjs --check`.
- **`apps/web` `lib`** was `["dom"]` alone. It is now `["dom", "dom.iterable", "es2022"]`, the
  same as its spec config, because linked resumekit source uses `Intl.ListFormat` and
  `Array.prototype.at`.
- **Vitest inlines `@resumekit/react`** (`server.deps.inline`). The package's unbundled modules
  import their stylesheets, and Node cannot load `.css`. resumekit's README should say so for
  other Vitest/Jest users.
- **The API stages the export bundle.**
  - `api:stage-export-bundle` copies `dist/export-bundle` out of the resolved package (a linked
    checkout included) into `apps/api/.export-bundle/`. `build` depends on it and copies assets
    from there.
  - Asset globbing skips `node_modules` and anything in the root `.gitignore`, so that folder is
    ignored in `apps/api/.gitignore` instead. The production artifact installs runtime
    dependencies only.
  - Verified: `apps/api/dist/assets/export/bundle.{js,css}` are byte-identical to the
    package's.
- **Removed from resumegraph:** `libs/resume-templates`, the `scope:templates` lint scope (now
  `bannedExternalImports` on `@resumekit/react` for api, agents, core, billing and design), the
  `template-author` agent, `docs/template-contract.md` and CI's `check-templates` step. All of
  these now live in resumekit.
- **Verified:**
  - test, typecheck, lint and build pass for core, agents, api, web, marketing and ui-billing:
    401, 58, 13, 498, 373 and 748 tests.
  - `tsc -b apps/web/tsconfig.spec.json` and `nx format:check` pass.
  - The marketing build is **byte-identical** to `main` (82 files).
  - Linked: every project typechecks, the dev server serves `@resumekit/react` from the
    checkout's `src`, and an edit there is served at once with an HMR timestamp, with one React.
