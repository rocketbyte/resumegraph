## 1. Dead code (apps/web)

- [x] 1.1 Delete `ui/ChatBubble.tsx`, its export, test and CSS (`ui/Toast.tsx` stays: `BillingNotices` uses it)
- [x] 1.2 Delete shadcn `card`, `kbd`, `progress`, `radio-group`, `scroll-area`
- [x] 1.3 Remove unused type re-exports from `ui/index.ts`
- [x] 1.4 Remove CSS rules whose selectors match only unused classes
- [x] 1.5 Remove unused translation keys from `messages/en.json` and `messages/es.json`

## 2. Dependencies and libraries

- [x] 2.1 Remove `@dnd-kit/utilities` (apps/web) and `@google-cloud/storage` (apps/api)
- [x] 2.2 Move `OrderSummary` into `apps/web/src/features/checkout/` and delete `libs/ui-billing` with its workspace wiring

## 3. Housekeeping and checks

- [x] 3.1 Archive OpenSpec changes marked ✅ in the ROADMAP (17 archived; `cobalt-template` waits for `meridian-template`, which introduces the requirement it modifies)
- [x] 3.2 Remove local build output and debug logs
- [x] 3.3 Run `pnpm nx run-many -t test,typecheck,lint -p core api web marketing`, `pnpm exec tsc -b apps/web/tsconfig.spec.json`, `pnpm nx format:check`
