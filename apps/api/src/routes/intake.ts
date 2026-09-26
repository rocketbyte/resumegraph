import { Hono } from 'hono';
import { randomUUID } from 'node:crypto';
import {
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
    await deps.rateLimit(owner, 'extract');
    const parsed = ResumeIntakeRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    const key = `resumes/${owner}/${randomUUID()}`;

    if ('resume_text' in parsed.data) {
      const bytes = new TextEncoder().encode(parsed.data.resume_text);
      await deps.fileStore.put(key, bytes, { contentType: 'text/plain' });
      return c.json({ resume_ref: key, resume_text: parsed.data.resume_text });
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
      return c.json({ resume_ref: key, resume_text });
    } catch (err) {
      if (err instanceof UnsupportedMediaTypeError) {
        return c.json({ error: 'unsupported_media_type' }, 415);
      }
      /* The file is stored under `key`, so the failure names it. */
      const reference = await deps.reportFailure(err, {
        process: 'intake.extract',
        subjectId: key,
        ownerId: owner,
        retry: 'resend',
      });
      return c.json(
        { error: 'extraction_failed', ...(reference && { reference }) },
        502,
      );
    }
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
