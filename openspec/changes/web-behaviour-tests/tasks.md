## 1. Suites

- [x] 1.1 Delete `template.spec.tsx`, `theme-tokens.spec.ts` and the wrapper/small-component specs
- [x] 1.2 Delete the `relativeTime`, `i18n/rich` and `coverLetterText` specs

## 2. Cases

- [x] 2.1 Remove the implementation-detail and duplicate cases from the route and feature suites

## 3. Checks

- [x] 3.1 Run `pnpm nx run-many -t test,typecheck,lint -p web`, `pnpm exec tsc -b apps/web/tsconfig.spec.json`, `pnpm nx format:check`
