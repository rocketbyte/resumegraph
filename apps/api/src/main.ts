import { getRequestListener, serve } from '@hono/node-server';
import { onRequest } from 'firebase-functions/v2/https';
import { createApp } from './app.js';
import { buildDeps } from './composition.js';

// Load a local `.env` for development (no-op in the Functions runtime / tests).
if (!process.env['VITEST']) {
  try {
    process.loadEnvFile();
  } catch {
    // no .env present — rely on the process environment
  }
}

/** Production wiring: Anthropic adapter + Firestore store (adapters are lazy). */
export const app = createApp(buildDeps());

/**
 * Cloud Functions v2 entry (Firebase reads this `api` export). `getRequestListener`
 * turns the Hono Web `fetch` handler into a Node listener `onRequest` accepts, so
 * ONE function serves the whole app. `timeoutSeconds: 3600` is the 60-minute
 * ceiling; the SPA calls the streaming endpoint on this function's DIRECT url,
 * never through a Hosting rewrite (Hosting caps proxied requests at 60s).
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

const underFunctionsRuntime = Boolean(
  process.env['K_SERVICE'] ?? process.env['FUNCTION_TARGET'],
);
if (!process.env['VITEST'] && !underFunctionsRuntime) {
  const port = Number(process.env['PORT'] ?? 3000);
  serve({ fetch: app.fetch, port }, (info) => {
    console.log(`cvgs-api listening on http://localhost:${info.port}`);
  });
}
