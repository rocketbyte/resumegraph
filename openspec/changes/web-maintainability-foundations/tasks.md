## 1. API clients (apps/web)

- [x] 1.1 Move the HTTP helpers and shared errors from `src/api.ts` into `src/api/http.ts`
- [x] 1.2 Move each client with its errors into `src/api/<domain>.ts`; `src/api.ts` re-exports them

## 2. Consistency (apps/web)

- [x] 2.1 Replace every `cx(` with `cn(` from `@/lib/utils`; delete `src/ui/cx.ts` and its export
- [x] 2.2 Fix the ESLint warnings in source; allow `!` in spec files only (a missing lookup fails the test on that line)
- [x] 2.3 Make the web lint target fail on warnings (`--max-warnings=0`)

## 3. Checks

- [x] 3.1 Run `pnpm nx run-many -t test,typecheck,lint,build -p web`, `pnpm exec tsc -b apps/web/tsconfig.spec.json`, `pnpm nx format:check`
