# resumekit: the resume builder as a dependency

The templates, the editing kit, the paginator, the static renderer and the PDF export bundle
live in the public [rocketbyte/resumekit](https://github.com/rocketbyte/resumekit) repository and
reach this one as two npm packages:

| Package             | Used by                                                           | What                                                        |
| ------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------- |
| `@resumekit/schema` | `libs/core` (re-exported: import it from `@cvgs/core`)            | Resume object, template catalog, presentation overlay (zod) |
| `@resumekit/react`  | `apps/web`; `apps/marketing` (`/static` only); `apps/api` (asset) | Templates, editor kit, `/static`, `dist/export-bundle`      |

Lint keeps `@resumekit/react` out of every other project, and out of marketing except for
`/static` (`eslint.config.mjs`, `apps/marketing/eslint.config.mjs`).

## Upgrading

Both packages are released together at one version. Change the version in the `catalog:` block
of `pnpm-workspace.yaml`, run `pnpm install`, and open a PR of its own:

```sh
pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing
pnpm exec tsc -b apps/web/tsconfig.spec.json
```

Read the release notes first. Below 1.0 a **minor** may be breaking: a schema that rejects data
it used to accept is a data migration here, not a dependency bump. Stored presentations and
resumes are validated with these schemas.

## Working on resumekit from here

To change a template and see it in this app without publishing:

```sh
git clone https://github.com/rocketbyte/resumekit ../resumekit   # once
(cd ../resumekit && pnpm install)                                # once
pnpm dev:link        # or RESUMEKIT_DIR=/path/to/resumekit pnpm dev:link
pnpm nx serve web
```

Edits in `../resumekit/packages/*/src` now reach the running app with hot reload: no build, no
reinstall. How it works:

- **The link.** `dev:link` adds two `link:` overrides to `pnpm-workspace.yaml`, so every project
  that depends on `@resumekit/*` gets the checkout.
- **Source, not `dist`.** The checkout's `exports` carry a `@resumekit/source` condition pointing
  at `src/`, which `apps/web`'s Vite config and `tsconfig.base.json` resolve. The published
  packages don't carry it, so a registry install resolves `dist`.
- **One copy of shared packages.** `dev:link` points the checkout's own `zod`, `react`,
  `react-dom` and their types at this workspace's copies. Two Reacts break hooks, and two copies
  of zod's types exhaust TypeScript's memory.
- **Vite may serve the checkout.** `server.fs.allow` admits it, found from the link itself.

Things to know:

- **`/static` and the PDF bundle are built artifacts.** After changing what they render, run
  `pnpm build` in the checkout. The marketing build and the API pick the new output up from the
  same link (`CVGS_EXPORT_ASSETS`, see `docs/pdf-export.md`).
- **`pnpm install` inside the checkout** restores its own copies of the shared packages. Run
  `pnpm dev:link` again afterwards.
- **`pnpm dev:unlink` before committing.** It restores `pnpm-workspace.yaml`, the lockfile and the
  checkout. CI runs `node tools/resumekit/link.mjs --check` and fails on a committed link.

Ship the change from resumekit (a `feat:`/`fix:` PR there, then its release PR), then upgrade
here.
