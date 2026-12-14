import {
  ApplicationSummarySchema,
  ApplicationViewSchema,
  CoverLetterSummarySchema,
  CoverLetterViewSchema,
  letterBodyText,
  NewApplicationSchema,
  type CoverLetterSummary,
  RunSummarySchema,
  type ApplicationSummary,
  type ApplicationView,
  type NewApplication,
  type RunSummary,
} from '@resumegraph/core';
import { z } from 'zod';
import type { ResumeContact } from './applicant.js';

/** What the popup needs from the API, injectable so the popup is testable. */
export interface TrackerClient {
  /** The candidate's applications, for recognising a posting already tracked. */
  applications(): Promise<ApplicationSummary[]>;
  create(application: NewApplication): Promise<ApplicationView>;
  /** One application, with the documents linked to it. */
  application(id: string): Promise<ApplicationView>;
  /** Finished resumes still in the library, newest first. */
  resumes(): Promise<RunSummary[]>;
  /** Every resume still in the library, finished or not, newest first. */
  library(): Promise<RunSummary[]>;
  /**
   * Writes a resume to an application's saved posting from the career record,
   * in the background with no interview: one tailoring from the
   * allowance, as in the app. Answers when it is written — about a minute —
   * or at once when one is already being written for this job.
   */
  tailorInBackground(applicationId: string): Promise<TailoringStart>;
  /** Where a run is: for one already being written by an earlier click. */
  runStatus(runId: string): Promise<RunSummary['status']>;
  /** The contact part of one resume, to fill a form with. */
  resume(id: string): Promise<ResumeContact>;
  /** That resume as the PDF the candidate would download, as base64. */
  resumePdf(id: string): Promise<string>;
  /** What was sent, with which resume: moves a saved application to applied. */
  recordSubmission(
    applicationId: string,
    runId: string,
    coverLetterId?: string,
  ): Promise<void>;
  /** Cover letters still in the library, newest first. */
  coverLetters(): Promise<CoverLetterSummary[]>;
  /** One letter's body, as the text a form's letter box takes. */
  coverLetterText(id: string): Promise<string>;
  /** That letter as its PDF, as base64. */
  coverLetterPdf(id: string): Promise<string>;
  /** A note on an application, in the candidate's words. */
  addNote(applicationId: string, text: string): Promise<void>;
}

/** How a tailoring start ended, as the extension acts on it. */
export type TailoringStart =
  /** Written: it is in the library. */
  | { kind: 'ready'; runId: string }
  /** Already being written for this job, by an earlier click. */
  | { kind: 'writing'; runId: string }
  /** No career profile to tailor from: the app's own flow asks for a resume. */
  | { kind: 'noResume' }
  /** No tailorings left this period. */
  | { kind: 'quota' }
  /** It failed; when the run exists, the app can retry it. */
  | { kind: 'failed'; runId?: string };

/** The export answered with a limit or an outage: fill without the file. */
export class PdfUnavailableError extends Error {}

/** The request was refused because the session is gone: connect again. */
export class SignedOutError extends Error {}

/** A field the schema refused, named, before anything is sent. */
export class InvalidFieldError extends Error {
  constructor(readonly field: string) {
    super(`invalid ${field}`);
  }
}

const PageSchema = z.object({ items: z.array(ApplicationSummarySchema) });
const RunPageSchema = z.object({ items: z.array(RunSummarySchema) });

/* Only what a form needs; the resume object carries much more. */
const ResumeContactSchema = z.object({
  result: z
    .object({
      resume_object: z.object({
        name: z.string().optional(),
        contact: z
          .object({
            email: z.string().optional(),
            phone: z.string().optional(),
            location: z.string().optional(),
          })
          .optional(),
        links: z
          .array(z.object({ label: z.string().optional(), url: z.string() }))
          .optional(),
        experience: z
          .array(
            z.object({
              title: z.string().optional(),
              company: z.string().optional(),
            }),
          )
          .optional(),
        education: z
          .array(
            z.object({
              school: z.string().optional(),
              degree: z.string().optional(),
              field: z.string().optional(),
              end: z.string().optional(),
            }),
          )
          .optional(),
      }),
    })
    .optional(),
});

/* Bytes to base64 in slices, so a large file never overflows the call stack. */
function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export interface TrackerClientOptions {
  /** The API's quick function. */
  base: string;
  /**
   * The API's long-request function, for background tailoring and PDFs: the
   * quick one cuts a request off at 60 seconds. Defaults to `base`.
   */
  work?: string;
  idToken(): Promise<string | null>;
  fetch?: typeof fetch;
}

/* Past the server's own limits (60 s quick, 600 s long), a request is lost. */
const QUICK_TIMEOUT_MS = 30_000;
const WORK_TIMEOUT_MS = 610_000;

export function createTrackerClient(
  options: TrackerClientOptions,
): TrackerClient {
  const { base, idToken } = options;
  const work = options.work ?? base;
  const fetchImpl = options.fetch ?? ((...args) => fetch(...args));

  async function send(path: string, init: RequestInit = {}, long = false) {
    const token = await idToken();
    if (!token) throw new SignedOutError();
    const res = await fetchImpl(`${long ? work : base}${path}`, {
      ...init,
      headers: {
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(long ? WORK_TIMEOUT_MS : QUICK_TIMEOUT_MS),
    });
    if (res.status === 401) throw new SignedOutError();
    return res;
  }

  /* A document's PDF from its export route; a limit or an outage is its own error. */
  async function pdf(path: string): Promise<string> {
    const res = await send(path, { method: 'POST' }, true);
    if (res.status === 429 || res.status === 503) {
      throw new PdfUnavailableError(String(res.status));
    }
    if (!res.ok) throw new Error(`request failed: ${res.status}`);
    return toBase64(new Uint8Array(await res.arrayBuffer()));
  }

  async function call(path: string, init: RequestInit = {}) {
    const res = await send(path, init);
    if (!res.ok) throw new Error(`request failed: ${res.status}`);
    return res.json() as Promise<unknown>;
  }

  return {
    async applications() {
      return PageSchema.parse(await call('/applications?limit=200')).items;
    },
    async create(application) {
      /* The schema the API validates with, so a refusal is caught here, named. */
      const checked = NewApplicationSchema.safeParse(application);
      if (!checked.success) {
        throw new InvalidFieldError(String(checked.error.issues[0]?.path[0]));
      }
      return ApplicationViewSchema.parse(
        await call('/applications', {
          method: 'POST',
          body: JSON.stringify(checked.data),
        }),
      );
    },
    async application(id) {
      return ApplicationViewSchema.parse(
        await call(`/applications/${encodeURIComponent(id)}`),
      );
    },
    async resumes() {
      const page = RunPageSchema.parse(await call('/runs?limit=50'));
      return page.items.filter((r) => r.status === 'done' && !r.archived_at);
    },
    async library() {
      const page = RunPageSchema.parse(await call('/runs?limit=50'));
      return page.items.filter((r) => !r.archived_at);
    },
    async tailorInBackground(applicationId) {
      const res = await send(
        '/runs/unattended',
        {
          method: 'POST',
          body: JSON.stringify({ application_id: applicationId }),
        },
        true,
      );
      const body = (await res.json().catch(() => ({}))) as {
        run_id?: unknown;
        error?: unknown;
      };
      const runId = typeof body.run_id === 'string' ? body.run_id : undefined;
      if (res.status === 200 && runId) return { kind: 'ready', runId };
      if (res.status === 202 && runId) return { kind: 'writing', runId };
      if (res.status === 402) return { kind: 'quota' };
      if (body.error === 'no_resume_source') return { kind: 'noResume' };
      return { kind: 'failed', ...(runId && { runId }) };
    },
    async runStatus(runId) {
      const run = z
        .object({ status: RunSummarySchema.shape.status })
        .parse(await call(`/runs/${encodeURIComponent(runId)}`));
      return run.status;
    },
    async resume(id) {
      const run = ResumeContactSchema.parse(
        await call(`/runs/${encodeURIComponent(id)}`),
      );
      return run.result?.resume_object ?? {};
    },
    resumePdf: (id) => pdf(`/runs/${encodeURIComponent(id)}/export`),
    async recordSubmission(applicationId, runId, coverLetterId) {
      await call(
        `/applications/${encodeURIComponent(applicationId)}/submission`,
        {
          method: 'PUT',
          body: JSON.stringify({
            run_id: runId,
            ...(coverLetterId && { cover_letter_id: coverLetterId }),
          }),
        },
      );
    },
    async coverLetters() {
      const list = z
        .array(CoverLetterSummarySchema)
        .parse(await call('/cover-letters'));
      return list
        .filter((l) => !l.archived_at)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async coverLetterText(id) {
      const view = CoverLetterViewSchema.parse(
        await call(`/cover-letters/${encodeURIComponent(id)}`),
      );
      return letterBodyText(view.letter);
    },
    coverLetterPdf: (id) =>
      pdf(`/cover-letters/${encodeURIComponent(id)}/export`),
    async addNote(applicationId, text) {
      await call(`/applications/${encodeURIComponent(applicationId)}/notes`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
    },
  };
}
