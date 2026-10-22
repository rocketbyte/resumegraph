import { Hono } from 'hono';
import { randomUUID } from 'node:crypto';
import {
  JobIntakeRequestSchema,
  ResumeIntakeRequestSchema,
  UnsupportedMediaTypeError,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';
import { callerIsGuest } from '../auth.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Resume + job intake routes. The upload is read in memory and never stored:
 * nothing reads an original back, so keeping one would be holding a résumé for
 * no purpose (`data-retention`, #28).
 */
export function intakeRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  r.post('/intake/resume', async (c) => {
    const owner = await deps.owner(c);
    await deps.rateLimit(owner, 'extract');
    // A guest's upload also counts against their network's hourly limit (#117).
    if (callerIsGuest(c)) await deps.guestLimit(c, 'extract');
    const parsed = ResumeIntakeRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json(
        { error: 'invalid_request', issues: parsed.error.issues },
        400,
      );
    }

    if ('resume_text' in parsed.data) {
      return c.json({ resume_text: parsed.data.resume_text });
    }

    const bytes = new Uint8Array(Buffer.from(parsed.data.data, 'base64'));
    if (bytes.byteLength > MAX_UPLOAD_BYTES) {
      return c.json({ error: 'payload_too_large' }, 413);
    }
    try {
      const resume_text = await deps.extractor.extractText(
        bytes,
        parsed.data.content_type,
      );
      return c.json({ resume_text });
    } catch (err) {
      if (err instanceof UnsupportedMediaTypeError) {
        return c.json({ error: 'unsupported_media_type' }, 415);
      }
      /* Names the attempt, not a file: the bytes were never kept. */
      const reference = await deps.reportFailure(err, {
        process: 'intake.extract',
        subjectId: `upload:${randomUUID()}`,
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
