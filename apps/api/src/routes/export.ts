import { Hono } from 'hono';
import type { Context } from 'hono';
import {
  asResumeObject,
  cheapestPlanGranting,
  letterDate,
  letterPrintedDate,
  planHasGrant,
  type DocumentRenderer,
  type RenderDocumentRequest,
  type ResumeObject,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';
import {
  EXPORT_TTL_SECONDS,
  exportCacheKey,
  exportObjectKey,
  letterExportCacheKey,
} from '../export/cache.js';

/**
 * `POST /runs/:id/export` — the resume as a file.
 *
 * Four gates, in this order, and the order is the point:
 *
 *  1. **Authenticated.** `deps.owner` verifies the caller's Firebase ID token
 *     against Google's signing keys. There is no unauthenticated path to this
 *     route and no header a client can set to become someone.
 *  2. **Owner-scoped.** The run is loaded BY owner, so another account's run is
 *     not found rather than refused — the response discloses nothing about
 *     whether the id exists.
 *  3. **Entitled.** `template_export` is checked HERE, on the server. It was
 *     previously honoured only by the editor's own UI, which is a hint and not a
 *     gate: before this route existed nothing on the server could be reached
 *     without it, and now something can.
 *  4. **Unmetered.** No model call happens, so no allowance is consumed. The
 *     entitlement already decided who may export.
 */
export function exportRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  r.post('/runs/:id/export', async (c) => {
    // Who is asking comes first: a guest is refused before anything else (#117).
    const owner = await deps.owner(c);
    const renderer = deps.documentRenderer;
    /*
     * Not configured is a state, not a fault — the same shape the payment routes
     * use. Every other route still works and this one says why it cannot.
     */
    if (!renderer) return c.json({ error: 'export_unavailable' }, 503);

    await deps.rateLimit(owner, 'export');
    const run = await deps.runStore.get(c.req.param('id'), owner);
    // Missing, another owner's, and unfinished are one response on purpose.
    if (!run?.result) return c.json({ error: 'not_found' }, 404);

    const refused = await refuseUnentitled(c, deps, owner);
    if (refused) return refused;

    const resume: ResumeObject = asResumeObject(run.result.resume_object);
    const presentation = run.presentation;
    const key = exportCacheKey({
      resume,
      presentation,
      rendererVersion: deps.rendererVersion ?? 'unknown',
    });

    return deliver(c, deps, renderer, owner, {
      request: { resume, presentation },
      key,
      fileName: `resume-${run.run_id}.pdf`,
      subjectId: run.run_id,
    });
  });

  /*
   * `POST /cover-letters/:id/export` — the letter as a file. The same gates, in
   * the same order, and the same renderer: a letter is a document like a
   * resume, drawn by the one bundle that draws it on screen.
   */
  r.post('/cover-letters/:id/export', async (c) => {
    const owner = await deps.owner(c);
    const renderer = deps.documentRenderer;
    if (!renderer) return c.json({ error: 'export_unavailable' }, 503);

    await deps.rateLimit(owner, 'export');
    const view = await deps.coverLetterStore.getById(owner, c.req.param('id'));
    if (!view) return c.json({ error: 'not_found' }, 404);

    const refused = await refuseUnentitled(c, deps, owner);
    if (refused) return refused;

    const request = {
      letter: view.letter,
      date: letterDate(letterPrintedDate(view)),
    };
    const key = letterExportCacheKey({
      ...request,
      rendererVersion: deps.rendererVersion ?? 'unknown',
    });

    return deliver(c, deps, renderer, owner, {
      request,
      key,
      fileName: `cover-letter-${view.id}.pdf`,
      subjectId: view.id,
    });
  });

  return r;
}

/**
 * `template_export` is checked HERE, on the server, for every file. Told what
 * grants it rather than a bare refusal: the candidate is being asked to buy
 * something, so the answer has to name it. The cheapest plan that sells the
 * entitlement is derived from the catalog, so a pricing change moves this
 * without an edit.
 */
async function refuseUnentitled(c: Context, deps: RunsDeps, owner: string) {
  const usage = await deps.usageView(owner);
  if (planHasGrant(usage.plan, 'template_export')) return null;
  return c.json(
    {
      error: 'not_entitled',
      entitlement: 'template_export',
      upgrade_to: cheapestPlanGranting('template_export')?.id ?? null,
    },
    403,
  );
}

/** The cached file, or a fresh render stored for next time. */
async function deliver(
  c: Context,
  deps: RunsDeps,
  renderer: DocumentRenderer,
  owner: string,
  job: {
    request: RenderDocumentRequest;
    key: string;
    fileName: string;
    /** The run or letter exported, named on a failure. */
    subjectId: string;
  },
) {
  const object = exportObjectKey(owner, job.subjectId, job.key);

  /*
   * The cache is the export's reliability story as much as its cost story: a
   * document that has been rendered once downloads again with the renderer
   * completely unavailable.
   */
  const cachedPdf = await deps.fileStore.get(object);
  if (cachedPdf) return pdfResponse(c, cachedPdf, job.fileName, true);

  let rendered;
  try {
    rendered = await renderer.render(job.request);
  } catch {
    /*
     * One retry, on a fresh request, and then it fails.
     *
     * A cold instance and a transient restart are the common failures and both
     * clear immediately; a document that hangs the layout engine is not, and
     * retrying it forever would hold an instance out of service for as long as
     * the candidate kept clicking. Two attempts distinguishes the two without
     * needing to know which it was.
     */
    try {
      rendered = await renderer.render(job.request);
    } catch (err) {
      // No detail in the response: the renderer's message can quote the document.
      const reference = await deps.reportFailure(err, {
        process: 'export.pdf',
        step: 'render',
        subjectId: job.subjectId,
        ownerId: owner,
        retry: 'resend',
      });
      return c.json(
        { error: 'render_failed', ...(reference && { reference }) },
        502,
      );
    }
  }
  await deps.resolveFailure(owner, job.subjectId, 'export.pdf');

  /*
   * Stored AFTER a successful render, never before — a failed export must
   * leave nothing behind, so there is no partial object for a later request to
   * find and mistake for a finished one.
   */
  await deps.fileStore.put(object, rendered.pdf, {
    contentType: 'application/pdf',
    ttlSeconds: EXPORT_TTL_SECONDS,
  });

  return pdfResponse(c, rendered.pdf, job.fileName, false);
}

/**
 * The file itself, over the authenticated request that asked for it.
 *
 * Deliberately not a signed URL. A signed URL is a bearer credential in a query
 * string: it lands in browser history, in a `Referer`, and in any log that
 * records URLs, and it grants the resume to whoever holds it for as long as it
 * lives. Streaming the bytes back over the request that was already
 * authenticated grants nothing extra and leaves nothing behind — the
 * authorization is the caller's own token, which is short-lived by construction.
 */
function pdfResponse(
  c: Context,
  pdf: Uint8Array,
  fileName: string,
  cached: boolean,
) {
  return c.body(pdf as unknown as ArrayBuffer, 200, {
    'content-type': 'application/pdf',
    'content-disposition': `attachment; filename="${fileName}"`,
    /*
     * The artifact is personal data and the response is per-account. No shared
     * cache may hold it, and a browser cache would outlive the entitlement that
     * allowed it.
     */
    'cache-control': 'no-store',
    // For the cache-outcome span and for the deploy check. Not personal data.
    'x-cvgs-render': cached ? 'cached' : 'rendered',
  });
}
