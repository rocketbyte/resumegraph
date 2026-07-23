import { getRequestListener, serve } from '@hono/node-server';
import { onRequest } from 'firebase-functions/v2/https';
import { app } from './app.js';

export { app } from './app.js';

/**
 * Cloud Functions v2 entry (Firebase reads this `api` export). `getRequestListener`
 * turns the Hono Web `fetch` handler into a Node `(req,res)` listener that
 * `onRequest` accepts, so ONE function serves the whole app.
 *
 * `timeoutSeconds: 3600` is the 60-minute ceiling (v2 = Cloud Run) — 30-60x the
 * 60-120s writer. Streaming is enabled; the SPA calls that endpoint on this
 * function's DIRECT url, never through a Hosting rewrite (Hosting caps proxied
 * requests at 60s).
 */
export const api = onRequest(
  {
    timeoutSeconds: 3600,
    memory: '512MiB',
    region: 'us-central1',
    concurrency: 8,
  },
  getRequestListener(app.fetch),
);

/**
 * Local standalone dev server (`nx serve api`). Skipped under the Functions
 * runtime (which sets `K_SERVICE`) and under tests, where we import `app`/`api`
 * without listening.
 */
const underFunctionsRuntime = Boolean(
  process.env['K_SERVICE'] ?? process.env['FUNCTION_TARGET'],
);
if (!process.env['VITEST'] && !underFunctionsRuntime) {
  const port = Number(process.env['PORT'] ?? 3000);
  serve({ fetch: app.fetch, port }, (info) => {
    console.log(`cvgs-api listening on http://localhost:${info.port}`);
  });
}
