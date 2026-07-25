import { Hono } from 'hono';
import { randomUUID } from 'node:crypto';
import {
  clampSourceResumeLimit,
  JobIntakeRequestSchema,
  ResumeIntakeRequestSchema,
  UnsupportedMediaTypeError,
} from '@cvgs/core';
import type { RunsDeps } from '../composition.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/** Resume + job intake routes. Stores the original upload owner-scoped. */
export function intakeRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  r.post('/intake/resume', async (c) => {
    const owner = await deps.owner(c);
    const parsed = ResumeIntakeRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    /*
     * Reuse path: the candidate picked a resume they already provided. The
     * original is read back and re-extracted (local, no model call) rather than
     * re-uploaded, so no second copy of the document is created and no second
     * source entry is recorded.
     */
    if ('resume_id' in parsed.data) {
      const source = await deps.sourceResumeStore.getById(
        owner,
        parsed.data.resume_id,
      );
      // Another user's id is 404, indistinguishable from one that never existed.
      if (!source) return c.json({ error: 'not_found' }, 404);
      const bytes = await deps.fileStore.get(source.resume_ref);
      // A record whose original is gone is stale, not a server fault: the
      // candidate's remedy is to upload again.
      if (!bytes) return c.json({ error: 'not_found' }, 404);
      const resume_text = await deps.extractor.extractText(
        bytes,
        source.content_type,
      );
      return c.json({
        resume_ref: source.resume_ref,
        resume_text,
        resume_id: source.id,
      });
    }

    const key = `resumes/${owner}/${randomUUID()}`;

    if ('resume_text' in parsed.data) {
      const bytes = new TextEncoder().encode(parsed.data.resume_text);
      await deps.fileStore.put(key, bytes, { contentType: 'text/plain' });
      const source = await deps.sourceResumeStore.record({
        owner_id: owner,
        resume_ref: key,
        content_type: 'text/plain',
      });
      return c.json({
        resume_ref: key,
        resume_text: parsed.data.resume_text,
        resume_id: source.id,
      });
    }

    const bytes = new Uint8Array(Buffer.from(parsed.data.data, 'base64'));
    if (bytes.byteLength > MAX_UPLOAD_BYTES) {
      return c.json({ error: 'payload_too_large' }, 413);
    }
    await deps.fileStore.put(key, bytes, {
      contentType: parsed.data.content_type,
    });
    try {
      const resume_text = await deps.extractor.extractText(
        bytes,
        parsed.data.content_type,
      );
      // Recorded only once the upload is known to be readable — an entry the
      // candidate cannot reuse is worse than no entry.
      const source = await deps.sourceResumeStore.record({
        owner_id: owner,
        resume_ref: key,
        filename: parsed.data.filename,
        content_type: parsed.data.content_type,
      });
      return c.json({ resume_ref: key, resume_text, resume_id: source.id });
    } catch (err) {
      if (err instanceof UnsupportedMediaTypeError) {
        return c.json({ error: 'unsupported_media_type' }, 415);
      }
      throw err;
    }
  });

  /*
   * GET /resumes/sources — the caller's own previously provided resumes, newest
   * first, so a new tailoring can start from one. Summary-only: no resume text,
   * and no storage key (the key stays a server-side detail).
   */
  r.get('/resumes/sources', async (c) => {
    const owner = await deps.owner(c);
    const limit = clampSourceResumeLimit(
      c.req.query('limit') === undefined
        ? undefined
        : Number(c.req.query('limit')),
    );
    return c.json(await deps.sourceResumeStore.listByOwner(owner, limit));
  });

  r.post('/intake/job', async (c) => {
    await deps.owner(c);
    const parsed = JobIntakeRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }
    return c.json({ job_text: parsed.data.job_text.trim() });
  });

  return r;
}
