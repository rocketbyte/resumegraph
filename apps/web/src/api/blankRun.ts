import {
  SUPPORTED_RESUME_TYPES,
  UnauthorizedError,
  type ResumeIntakeResponse,
} from '@resumegraph/core';
import { WORK, authHeaders, isBusy, jsonRequest, retryAfterS } from './http.js';

/**
 * Cover-letter generation + reads (#18). Generation is a billable, metered,
 * SSE-streamed endpoint mirroring the writer.
 */
/** Starting a document from scratch: no posting, no model call, no allowance. */
/**
 * Why an import could not be done, as far as the dialog needs to distinguish.
 *
 * Each of these gets a DIFFERENT sentence, because each has a different thing
 * the candidate can do next: choose another file, wait for the month to turn,
 * or simply try again. A single "import failed" would be true and useless.
 */
export class ImportError extends Error {
  constructor(
    message: string,
    readonly reason:
      | 'unsupported'
      | 'too_large'
      | 'unreadable'
      | 'quota_exceeded'
      | 'rate_limited'
      | 'failed',
    /** With `rate_limited`: seconds until it may be tried again. */
    readonly retryAfterS?: number,
  ) {
    super(message);
    this.name = 'ImportError';
  }
}

/**
 * The fewest characters a file must yield before it is worth a model call.
 *
 * A scanned or image-only PDF extracts to almost nothing, and sending that to
 * the structurer spends the candidate's allowance to produce an empty resume
 * that looks like the feature is broken. Checked in the CLIENT, before the
 * billable call — the server cannot tell "a very short resume" from "a scan"
 * any better, and this way the refusal is free.
 */
export const MIN_IMPORT_CHARS = 120;

/** A safety limit's refusal, thrown apart from a failed or refused import. */
async function throwIfLimited(res: Response): Promise<void> {
  if (res.status !== 429 || (await isBusy(res))) return;
  throw new ImportError('rate limited', 'rate_limited', retryAfterS(res));
}

export interface BlankRunClient {
  createBlankRun(): Promise<{ run_id: string }>;
  /**
   * Build a document from a resume the candidate already has: extract the file,
   * then structure it. Two calls because the first one already exists and does
   * the file handling and the storage — see `POST /intake/resume`.
   *
   * Billable: the structuring step consumes a source addition.
   */
  importResume(file: File): Promise<{ run_id: string }>;
}

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

export function createBlankRunClient(): BlankRunClient {
  return {
    createBlankRun: () => jsonRequest<{ run_id: string }>('/runs/blank', {}),
    importResume: async (file) => {
      const contentType = SUPPORTED_RESUME_TYPES.find((t) => t === file.type);
      if (!contentType) {
        throw new ImportError(`unsupported type: ${file.type}`, 'unsupported');
      }

      const intake = await fetch(`${WORK}/intake/resume`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify({
          content_type: contentType,
          filename: file.name,
          data: await fileToBase64(file),
        }),
      });
      if (intake.status === 401) throw new UnauthorizedError();
      if (intake.status === 413)
        throw new ImportError('file too large', 'too_large');
      if (intake.status === 415)
        throw new ImportError('unsupported file', 'unsupported');
      await throwIfLimited(intake);
      if (!intake.ok) throw new ImportError('extraction failed', 'failed');
      const { resume_text } = (await intake.json()) as ResumeIntakeResponse;

      /* Refused here rather than sent on: a scan yields a handful of characters
         and would spend an allowance to produce an empty resume. */
      if (resume_text.trim().length < MIN_IMPORT_CHARS) {
        throw new ImportError('too little text to read', 'unreadable');
      }

      const res = await fetch(`${WORK}/runs/import`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify({ resume_text }),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 402)
        throw new ImportError('allowance spent', 'quota_exceeded');
      await throwIfLimited(res);
      if (!res.ok)
        throw new ImportError(`import failed (${res.status})`, 'failed');
      return (await res.json()) as { run_id: string };
    },
  };
}
