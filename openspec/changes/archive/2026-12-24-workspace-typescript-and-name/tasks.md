## 1. Name

- [x] 1.1 Rename `@cvgs/*` to `@resumegraph/*` in packages, imports, conditions, docs and living specs; reinstall

## 2. TypeScript configuration

- [x] 2.1 Convert every `eslint.config.mjs` to `eslint.config.ts`; let the boundary rule allow an extensionless config import
- [x] 2.2 Drop JavaScript globs and stale ESLint excludes from the web and API `tsconfig` files

## 3. Checks

- [x] 3.1 `pnpm nx run-many -t test,typecheck,lint,build -p core agents api web marketing`, the web spec typecheck, `pnpm nx format:check`
