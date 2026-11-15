import { z } from 'zod';

/**
 * For a browser: validate without compiling schemas through `new Function`.
 *
 * zod probes whether `eval` is allowed the first time it parses an object, by
 * calling `new Function` inside a try/catch. The throw is swallowed, but a
 * Content Security Policy without `'unsafe-eval'` still reports the attempt, so
 * every page load filed a CSP violation (Sentry RESUME-GRAPH-WEB-2D). Jitless
 * parsing skips the probe; the compiled fast path only matters for the bulk
 * parsing the API does, which keeps it. Sets zod's global config, which every
 * copy of zod in the bundle shares.
 */
export function validateWithoutEval(): void {
  z.config({ jitless: true });
}
