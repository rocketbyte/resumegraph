## 0. Prerequisites (owner action)

- [x] 0.1 Create the npm organization `resumekit` (free, public packages) and add maintainers
- [x] 0.2 npm trusted publishing can only be configured on a package that exists: publish `0.1.0`
      once by hand from a clean checkout of the release commit (maintainer 2FA), then configure
      trusted publishing for both packages → `rocketbyte/resumekit`, workflow `release.yml`;
      every later version publishes from CI only
- [x] 0.3 Confirm MIT for code and that every template, fixture and font may be public

## 1. Extract with history (scratch clone, nothing pushed)

- [x] 1.1 `git filter-repo` per design §8 into a scratch clone; verify `git log --follow` on a
      template and on `template.ts`
- [x] 1.2 `gitleaks detect` and a manual pass over fixtures (`src/static/fixtures.ts`,
      `gallery/fixture.ts`, spec fixtures) for real resume content; rewrite to synthetic data and
      purge from history if any is found
- [x] 1.3 Merge into `resumekit` (`--allow-unrelated-histories`) on a branch; do not push yet

## 2. resumekit workspace

- [x] 2.1 Root: `pnpm-workspace.yaml`, `package.json` (`packageManager`, `engines`), shared
      `tsconfig.base.json`, ESLint, Prettier, `.editorconfig`, `.nvmrc`; versions aligned with
      resumegraph
- [x] 2.2 `packages/schema`: move modules, add `locale.ts`, `index.ts` exporting exactly what
      `@cvgs/core` re-exports; `zod` as peer + dev; `tsc` build; lint rule: imports limited to `zod`
- [x] 2.3 `packages/react`: replace `@cvgs/core` with `@resumekit/schema` (codemod over 134 imports);
      unbundled `tsc` build (design §10); fold
      `build-static` and `build-export` into `build`; copy CSS and fonts with OFL texts to `dist`
- [x] 2.4 `exports` + `publishConfig.exports` per design §4; `files`, `sideEffects`, `engines`,
      `repository`, `homepage`, `keywords`, `license`
- [x] 2.5 `gallery/` as a private workspace app (`pnpm gallery`)
- [x] 2.6 Tests run green in the new repo: conformance, parity, pagination, export entry,
      `check-templates`
- [ ] 2.7 `pnpm dev` script: `generate-templates --watch` + static/export Vite builds in `--watch`

## 3. Distribution checks and release (resumekit CI)

- [x] 3.1 (Superseded: `dev:link` writes `link:` overrides itself, design §11.) Confirm how `pnpm link <dir>` records a link in pnpm 10.33 (override vs lockfile) with a
      throwaway consumer; record the finding in design §7
- [x] 3.2 `ci.yml`: install (frozen), typecheck, lint, test, `check-templates`, build, `publint
--strict`, `attw --profile esm-only` on the `pnpm pack` tarball,
      `changeset status --since=origin/main`
- [x] 3.3 release-please (`linked-versions`) for both packages; `release.yml` with
      `release-please-action`, `permissions: id-token: write, contents: write, pull-requests: write`,
      publish via trusted publishing (no `NPM_TOKEN`)
- [x] 3.4 README (install, peers, quick start, CSS + fonts, `/static`, `/export`), CONTRIBUTING
      (linked dev loop, changesets, what counts as breaking), CODE_OF_CONDUCT, SECURITY, issue
      templates
- [x] 3.5 Move `.claude/agents/template-author.md` and `docs/template-contract.md`; repoint paths
- [ ] 3.6 Push, open PR, merge; publish `0.1.0` (task 0.2), then cut `0.1.1` through CI to prove the
      release path; verify provenance on npm and install into a blank Vite app

## 4. resumegraph consumes the packages (one PR)

- [x] 4.1 `pnpm-workspace.yaml` catalog with exact `0.1.0`; `libs/core`, `apps/web`,
      `apps/marketing`, `apps/api` (dev) depend on `catalog:`
- [x] 4.2 `libs/core`: replace the moved modules with re-exports; `user.ts` imports `LocaleSchema`;
      test that core's catalog `===` the package's
- [x] 4.3 `apps/web`, `apps/marketing`: rewrite imports and CSS `@import`s to `@resumekit/react`
- [x] 4.4 `apps/api`: stage `@resumekit/react/dist/export-bundle` into `.export-bundle/` (design §11); drop the
      `resume-templates:build-export` dependsOn; repoint the two integration specs and the
      `assets.ts` hint
- [x] 4.5 Lint: `bannedExternalImports` per design §6; remove `scope:templates` rules
- [x] 4.6 Linked dev: `customConditions`, Vite/Vitest `resolve.conditions`, `dedupe`, `fs.allow`;
      `dev:link` / `dev:unlink` scripts; CI + pre-commit guard against committed `link:`
- [x] 4.7 Delete `libs/resume-templates`; update `CLAUDE.md` (Resume templates, Nx boundaries,
      Marketing previews paths), `add-template-preview` skill, `docs/marketing-template-previews.md`,
      `apps/api/README.md`
- [x] 4.8 `.github/dependabot.yml`: `@resumekit/*` ignored for version updates (upgraded deliberately)
- [x] 4.9 Verify: `pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing`,
      `pnpm exec tsc -b apps/web/tsconfig.spec.json`, `pnpm nx format:check`, marketing build
      papers byte-identical to `main`, a local PDF export, and the linked loop (edit → HMR) once
- [ ] 4.10 ROADMAP status updated and this change archived
