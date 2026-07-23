import { Hono } from 'hono';
import { CORE_PACKAGE } from '@cvgs/core';
import { AGENTS_DEPENDS_ON } from '@cvgs/agents';

/**
 * The one Hono `app` definition. It is served three ways from this single
 * source: local `serve` (`main.ts`), the Firebase emulator, and the deployed
 * Cloud Functions v2 entry (`index.ts`). Routes are added by later changes
 * (`runs-api`); at this stage it exposes only `GET /health`.
 */
export const app = new Hono();

app.get('/health', (c) =>
  c.json({
    status: 'ok',
    service: 'cvgs-api',
    deps: { core: CORE_PACKAGE, agents: AGENTS_DEPENDS_ON },
  }),
);
