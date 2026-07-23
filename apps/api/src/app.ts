import { Hono } from 'hono';

/**
 * The one Hono `app` definition. It is served three ways from this single
 * source: local `serve` (`main.ts`), the Firebase emulator, and the deployed
 * Cloud Functions v2 entry. Routes are added by later changes (`runs-api`); at
 * this stage it exposes only `GET /health`.
 */
export const app = new Hono();

app.get('/health', (c) => c.json({ status: 'ok', service: 'cvgs-api' }));
