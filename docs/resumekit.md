# resumekit: the resume builder as a dependency

The templates, the editing kit, the paginator, the static renderer and the PDF export bundle
live in the public [rocketbyte/resumekit](https://github.com/rocketbyte/resumekit) repository and
reach this one as two npm packages:

| Package             | Used by                                                       | What                                                        |
| ------------------- | ------------------------------------------------------------- | ----------------------------------------------------------- |
| `@resumekit/schema` | `libs/core` (re-exported: import it from `@resumegraph/core`) | Resume object, template catalog, presentation overlay (zod) |
| `@resumekit/react`  | `apps/web`                                                    | Templates (loaded on demand), editor kit, paginator         |
| `@resumekit/static` | `apps/marketing` (build time only)                            | Server render of a read-only page, pruned template CSS      |
| `@resumekit/export` | `apps/api` (an asset, staged by `stage-export-bundle.mjs`)    | The self-contained PDF document bundle                      |

Lint keeps `@resumekit/react` out of every other project, and marketing to `@resumekit/static`
(`eslint.config.mjs`, `apps/marketing/eslint.config.mjs`).

Templates load on demand (0.8). The app preloads one as soon as it is likely to be drawn (a
chooser card under the pointer or focus); tests import `@resumekit/react/all-templates`, which
makes every template draw synchronously.

## Upgrading

The four packages are released together at one version. Change the version in the `catalog:` block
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
  `react-dom` and their types at this workspace's copies, and so do the React peer links of the
  checkout's dependencies (`@dnd-kit`). Two Reacts break hooks, and two copies
  of zod's types exhaust TypeScript's memory.
- **Vite may serve the checkout.** `server.fs.allow` admits it, found from the link itself.

Things to know:

- **`/static` and the PDF bundle are built artifacts.** Keep `pnpm dev` running in the checkout:
  it regenerates templates from their descriptions and rebuilds both on every save. The API
  rereads the bundle on the next export (`CVGS_EXPORT_ASSETS`, see `docs/pdf-export.md`).
  Restart `nx serve marketing` to pick up a rebuilt `/static`: it loads the renderer once.
- **`pnpm install` inside the checkout** restores its own copies of the shared packages. Run
  `pnpm dev:link` again afterwards.
- **A link is never committed.** `pnpm dev:unlink` restores `pnpm-workspace.yaml`, the lockfile
  and the checkout. While linked you can still commit other work: the pre-commit hook
  (`.githooks/pre-commit`, enabled by `pnpm install`) only refuses a commit that stages the
  link, and CI runs `node tools/resumekit/link.mjs --check` as well.

Ship the change from resumekit (a `feat:`/`fix:` PR there, then its release PR), then upgrade
here.
