import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import {
  ArchiveRequestSchema,
  type CoverLetterSummary,
  type CoverLetterView,
} from '@cvgs/core';
import type { WriterAnswer } from '@cvgs/agents';
import type { RunsDeps } from '../composition.js';

/** In dev, include the error message in the response to aid debugging. */
function devDetail(err: unknown): string | undefined {
  const dev =
    process.env['CVGS_STORE'] === 'memory' ||
    process.env['CVGS_AUTH'] === 'dev';
  return dev ? (err instanceof Error ? err.message : String(err)) : undefined;
}

/**
 * Cover-letter routes. Generation is a billable LLM endpoint, so it is metered
 * in the SAME transaction that creates the letter (reserve → generate → commit,
 * release on failure) — it is never reachable un-metered. Grounds only in the
 * source run's resume + confirmed answers; the writer never invents.
 */
export function coverLetterRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  // POST /runs/:id/cover-letter — metered, SSE-streamed generation.
  r.post('/runs/:id/cover-letter', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    // Grounds in a completed interview: need the job spec and confirmed answers.
    if (!run || !run.job_spec || !run.answers) {
      return c.json({ error: 'not_found' }, 404);
    }

    // Metering gate: reserve BEFORE any LLM call; refuse when over the plan cap.
    const reservation = await deps.meter.reserve(owner);
    if (!reservation) return c.json({ error: 'quota_exceeded' }, 402);

    const jobSpec = run.job_spec;
    /*
     * The attribution travels with the answer. A cover letter names employers in
     * prose, so an answer placed at the wrong job is the same false claim here
     * as in a bullet — and this is the document a hiring manager actually reads.
     */
    const answers: WriterAnswer[] = run.answers.map((a) => ({
      requirement_id: a.requirement_id,
      question: a.question,
      answer: a.answer,
      ...(a.attribution ? { attribution: a.attribution } : {}),
      ...(a.attributed_roles ? { roles: a.attributed_roles } : {}),
    }));

    return streamSSE(c, async (stream) => {
      try {
        let letter;
        for await (const ev of deps.pipeline.coverLetter({
          resume_text: run.resume_text,
          job_spec: jobSpec,
          answers,
        })) {
          if (ev.type === 'delta') {
            await stream.writeSSE({ event: 'delta', data: ev.text });
          } else {
            letter = ev.letter;
            console.info('[usage]', {
              run_id: run.run_id,
              node: 'cover_letter_writer',
              input_tokens: ev.usage.inputTokens,
              output_tokens: ev.usage.outputTokens,
              cache_read_tokens: ev.usage.cacheReadTokens ?? 0,
              cache_write_tokens: ev.usage.cacheWriteTokens ?? 0,
            });
          }
        }

        if (letter) {
          const saved = await deps.coverLetterStore.save({
            owner_id: owner,
            run_id: run.run_id,
            target_role: jobSpec.title,
            letter,
          });
          await stream.writeSSE({
            event: 'result',
            data: JSON.stringify(saved),
          });
        } else {
          await deps.meter.release(reservation);
          await stream.writeSSE({ event: 'error', data: 'no_result' });
        }
      } catch (err) {
        console.error('[cover-letters] generate failed:', err);
        await deps.meter.release(reservation);
        await stream.writeSSE({
          event: 'error',
          data: devDetail(err) ?? 'generate_failed',
        });
      }
    });
  });

  // GET /cover-letters — owner-scoped summaries only (no letter body).
  r.get('/cover-letters', async (c) => {
    const owner = await deps.owner(c);
    const list: CoverLetterSummary[] =
      await deps.coverLetterStore.listByOwner(owner);
    return c.json(list);
  });

  // GET /cover-letters/:id — owner-scoped full letter.
  r.get('/cover-letters/:id', async (c) => {
    const owner = await deps.owner(c);
    const view: CoverLetterView | null = await deps.coverLetterStore.getById(
      owner,
      c.req.param('id'),
    );
    if (!view) return c.json({ error: 'not_found' }, 404);
    return c.json(view);
  });

  // PUT /cover-letters/:id/archive — archive or restore; nothing else changes.
  r.put('/cover-letters/:id/archive', async (c) => {
    const owner = await deps.owner(c);
    const parsed = ArchiveRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }
    const summary = await deps.coverLetterStore.setArchived(
      owner,
      c.req.param('id'),
      parsed.data.archived,
      new Date().toISOString(),
    );
    /* Same answer for missing and foreign, so nothing is disclosed. */
    if (!summary) return c.json({ error: 'not_found' }, 404);
    return c.json({ archived_at: summary.archived_at ?? null });
  });

  // DELETE /cover-letters/:id — the letter only; its résumé is untouched.
  r.delete('/cover-letters/:id', async (c) => {
    const owner = await deps.owner(c);
    const removed = await deps.coverLetterStore.remove(
      owner,
      c.req.param('id'),
    );
    if (!removed) return c.json({ error: 'not_found' }, 404);
    return c.body(null, 204);
  });

  return r;
}
