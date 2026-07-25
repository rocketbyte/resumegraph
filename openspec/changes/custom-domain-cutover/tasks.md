# Tasks: custom-domain-cutover

## 1. CORS accepts a list (`firebase-project`, MODIFIED)

- [x] 1.1 `apps/api/src/app.ts`: `corsOrigin()` returns `string[]` — split on commas, trim, drop
      blanks; keep the dev wildcard and the refuse-and-report path.
- [x] 1.2 `corsMatcher()`: exact match against any configured origin (trailing-dot tolerant),
      then preview-channel match against every Hosting-style entry; otherwise refuse.
- [x] 1.3 Tests: any configured origin is served; an unlisted origin is refused; previews still
      work when a custom domain is configured first; the existing dev, misconfiguration, and
      trailing-dot behaviors are unchanged.

## 2. Deployed configuration

- [x] 2.1 `apps/api/.env.deploy`: `CVGS_CORS_ORIGIN=https://resumegraph.io,https://resume-graph-stack.web.app`.
- [x] 2.2 `apps/api/README.md`: document the comma-separated form and that previews now survive a
      custom primary domain; update the CI variable table.
- [x] 2.3 Note the GitHub Actions `CVGS_CORS_ORIGIN` variable must be updated to the same value.

## 3. Firebase Auth

- [x] 3.1 Add `resumegraph.io` to the Auth authorized domains.

## 4. Sequencing

- [x] 4.1 ROADMAP: insert at #22 and renumber `pii-retention-deletion` → #23,
      `template-gallery-export` → #24, `latex-render-service` → #25.
- [x] 4.2 `openspec validate custom-domain-cutover --strict` passes.
