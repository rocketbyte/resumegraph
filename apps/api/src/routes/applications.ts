import { randomUUID } from 'node:crypto';
import { Hono, type Context } from 'hono';
import {
  APPLICATION_LIMITS,
  ActivityPageSchema,
  ApplicationLimitError,
  ApplicationListQuerySchema,
  ApplicationPatchSchema,
  ApplicationVersionConflictError,
  ArchiveRequestSchema,
  DocumentKindSchema,
  FromRunRequestSchema,
  ImportRunsRequestSchema,
  LinkDocumentRequestSchema,
  SubmissionRequestSchema,
  applicationFromRun,
  recordSubmission,
  withDocument,
  type DocumentKind,
  type ImportRunsResult,
  type NewApplication,
  NewApplicationSchema,
  NoteRequestSchema,
  PageQuerySchema,
  StageChangeRequestSchema,
  applicationEtag,
  applyApplicationPatch,
  applyStageChange,
  newApplicationRecord,
  toActivityEntry,
  toApplicationSummary,
  toApplicationView,
  versionFromIfMatch,
  type ActivityEntry,
  type ActivityRecord,
  type ApplicationRecord,
  type StageChangeRefusal,
} from '@resumegraph/core';
import type { z } from 'zod';

/** An activity entry's own fields, before it is placed in a log. */
type NewActivity = ActivityEntry extends infer E
  ? E extends ActivityEntry
    ? Omit<E, 'id' | 'application_id' | 'at'>
    : never
  : never;
import type { RunsDeps } from '../composition.js';
import {
  allApplications,
  applicationsHolding,
  documentLinkIndex,
  linkDocumentTo,
  unlinkDocumentFrom,
} from './application-links.js';

/**
 * The applications API (`job-applications`, #122). Free on every plan: no route
 * here draws on an allowance or checks a plan, and none calls a model.
 *
 * Written as a public contract from the start — strict input, `ETag` /
 * `If-Match` concurrency, cursor pages, stable error codes — because the same
 * module is mounted under `/v1` by `developer-api-v1` (#129).
 */
export function applicationRoutes(deps: RunsDeps): Hono {
  const r = new Hono();
  const store = deps.applicationStore;

  const bodyOf = (c: Context) =>
    c.req.json().catch(() => ({}) as Record<string, never>);

  /** Validation issues by path and message only — never the input echoed. */
  const invalid = (c: Context, error: z.ZodError) =>
    c.json(
      {
        error: 'invalid_request',
        issues: error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      },
      400,
    );

  const notFound = (c: Context) => c.json({ error: 'not_found' }, 404);

  /** One application, with its version as a strong entity tag. */
  const withEtag = (
    c: Context,
    record: ApplicationRecord,
    status: 200 | 201 = 200,
  ) => {
    c.header('ETag', applicationEtag(record.version));
    return c.json(toApplicationView(record), status);
  };

  const activityRecord = (
    owner_id: string,
    application_id: string,
    at: string,
    entry: NewActivity,
  ): ActivityRecord => ({
    id: randomUUID(),
    owner_id,
    application_id,
    at,
    ...entry,
  });

  r.get('/applications', async (c) => {
    const owner = await deps.owner(c);
    const query = ApplicationListQuerySchema.safeParse(c.req.query());
    if (!query.success) return invalid(c, query.error);
    const page = await store.list(owner, query.data);
    return c.json({ ...page, items: page.items.map(toApplicationSummary) });
  });

  /** A new record and its creation entry, under the account cap. */
  async function createApplication(
    owner: string,
    input: NewApplication,
    links: { kind: DocumentKind; id: string }[] = [],
  ): Promise<ApplicationRecord> {
    if ((await store.countActive(owner)) >= APPLICATION_LIMITS.perAccount) {
      throw new ApplicationLimitError('applications');
    }
    const now = new Date();
    let record = newApplicationRecord(
      input,
      { id: randomUUID(), owner_id: owner },
      now,
    );
    const entries: ActivityRecord[] = [
      activityRecord(owner, record.id, record.created_at, { kind: 'created' }),
    ];
    for (const link of links) {
      const linked = withDocument(record, link.kind, link.id, now);
      if (linked.ok && linked.changed) {
        record = { ...linked.next, version: 1 };
        entries.push(
          activityRecord(owner, record.id, record.created_at, {
            kind: 'document_linked',
            document: link,
          }),
        );
      }
    }
    await store.create(record, entries);
    return record;
  }

  /** The run and every letter written from it, to link together. */
  async function runLinks(owner: string, run_id: string) {
    const letters = await deps.coverLetterStore.listByOwner(owner);
    return [
      { kind: 'resume' as const, id: run_id },
      ...letters
        .filter((l) => l.run_id === run_id)
        .map((l) => ({ kind: 'cover_letter' as const, id: l.id })),
    ];
  }

  r.post('/applications', async (c) => {
    const owner = await deps.owner(c);
    const body = await bodyOf(c);

    /* From a tailored run (#125): idempotent, and the posting is copied here,
       server-side, never sent back by the client. */
    if (body && typeof body === 'object' && 'from_run_id' in body) {
      const parsed = FromRunRequestSchema.safeParse(body);
      if (!parsed.success) return invalid(c, parsed.error);
      const run = await deps.runStore.get(parsed.data.from_run_id, owner);
      if (!run) return notFound(c);
      const [existing] = await applicationsHolding(
        deps,
        owner,
        'resume',
        run.run_id,
      );
      if (existing) return withEtag(c, existing);
      const built = applicationFromRun(
        run,
        parsed.data.company,
        parsed.data.stage,
      );
      if (!built.ok) return c.json({ error: built.reason }, 400);
      const record = await createApplication(
        owner,
        built.input,
        await runLinks(owner, run.run_id),
      );
      c.header('Location', `/applications/${record.id}`);
      return withEtag(c, record, 201);
    }

    const parsed = NewApplicationSchema.safeParse(body);
    if (!parsed.success) return invalid(c, parsed.error);
    const record = await createApplication(owner, parsed.data);
    c.header('Location', `/applications/${record.id}`);
    return withEtag(c, record, 201);
  });

  /* Tailored runs brought in at once; a run that cannot be is skipped with its
     reason rather than failing the rest. */
  r.post('/applications/import', async (c) => {
    const owner = await deps.owner(c);
    const parsed = ImportRunsRequestSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    const tracked = new Set(
      (await allApplications(deps, owner)).flatMap((a) =>
        (a.documents ?? []).filter((d) => d.kind === 'resume').map((d) => d.id),
      ),
    );
    const result: ImportRunsResult = { created: [], skipped: [] };
    for (const { run_id, company } of parsed.data.runs) {
      if (tracked.has(run_id)) {
        result.skipped.push({ run_id, reason: 'already_tracked' });
        continue;
      }
      const run = await deps.runStore.get(run_id, owner);
      if (!run) {
        result.skipped.push({ run_id, reason: 'not_found' });
        continue;
      }
      const built = applicationFromRun(run, company, parsed.data.stage);
      if (!built.ok) {
        result.skipped.push({ run_id, reason: built.reason });
        continue;
      }
      try {
        const record = await createApplication(
          owner,
          built.input,
          await runLinks(owner, run_id),
        );
        tracked.add(run_id);
        result.created.push(record.id);
      } catch (error) {
        if (!(error instanceof ApplicationLimitError)) throw error;
        result.skipped.push({ run_id, reason: 'limit' });
      }
    }
    return c.json(result, result.created.length > 0 ? 201 : 200);
  });

  /* Declared before `/applications/:id`, which would otherwise match it. */
  r.get('/applications/document-links', async (c) => {
    const owner = await deps.owner(c);
    return c.json(await documentLinkIndex(deps, owner));
  });

  r.get('/applications/:id', async (c) => {
    const owner = await deps.owner(c);
    const record = await store.get(owner, c.req.param('id'));
    return record ? withEtag(c, record) : notFound(c);
  });

  r.patch('/applications/:id', async (c) => {
    const owner = await deps.owner(c);
    const ifMatch = c.req.header('If-Match');
    if (!ifMatch) return c.json({ error: 'precondition_required' }, 428);
    const expected = versionFromIfMatch(ifMatch);
    const parsed = ApplicationPatchSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);

    const updated = await store.mutate(owner, c.req.param('id'), (current) => {
      if (expected !== current.version) {
        throw new ApplicationVersionConflictError(current.version);
      }
      if (Object.keys(parsed.data).length === 0) return 'unchanged';
      return { next: applyApplicationPatch(current, parsed.data, new Date()) };
    });
    return updated ? withEtag(c, updated) : notFound(c);
  });

  /*
   * Idempotent by value — moving to the stage it is already in changes nothing
   * — so it needs no precondition: a drag racing an edit to the title should
   * not fail.
   */
  r.put('/applications/:id/stage', async (c) => {
    const owner = await deps.owner(c);
    const parsed = StageChangeRequestSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    let refused: StageChangeRefusal | undefined;

    const updated = await store.mutate(owner, c.req.param('id'), (current) => {
      const now = new Date();
      const result = applyStageChange(
        current,
        parsed.data.stage,
        parsed.data.at,
        now,
      );
      if (!result.ok) {
        refused = result.reason;
        return 'unchanged';
      }
      if (!result.changed) return 'unchanged';
      return {
        next: result.next,
        put: [
          activityRecord(owner, current.id, now.toISOString(), {
            kind: 'stage_changed',
            from: result.from,
            to: parsed.data.stage,
          }),
        ],
      };
    });
    if (!updated) return notFound(c);
    if (refused) {
      return c.json({ error: 'invalid_stage_date', reason: refused }, 400);
    }
    return withEtag(c, updated);
  });

  r.put('/applications/:id/archive', async (c) => {
    const owner = await deps.owner(c);
    const parsed = ArchiveRequestSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    const id = c.req.param('id');
    const { archived } = parsed.data;

    /* Restoring counts against the cap like creating does. */
    if (!archived) {
      const current = await store.get(owner, id);
      if (
        current?.archived &&
        (await store.countActive(owner)) >= APPLICATION_LIMITS.perAccount
      ) {
        throw new ApplicationLimitError('applications');
      }
    }

    const updated = await store.mutate(owner, id, (current) => {
      if (current.archived === archived) return 'unchanged';
      const now = new Date().toISOString();
      const { archived_at: _was, ...rest } = current;
      return {
        next: {
          ...rest,
          archived,
          ...(archived && { archived_at: now }),
          version: current.version + 1,
          updated_at: now,
        },
      };
    });
    if (!updated) return notFound(c);
    c.header('ETag', applicationEtag(updated.version));
    return c.json(toApplicationSummary(updated));
  });

  /** The document exists and is the owner's — a foreign id is as missing. */
  async function ownsDocument(owner: string, kind: DocumentKind, id: string) {
    return kind === 'resume'
      ? Boolean(await deps.runStore.get(id, owner))
      : Boolean(await deps.coverLetterStore.getById(owner, id));
  }

  r.put('/applications/:id/documents', async (c) => {
    const owner = await deps.owner(c);
    const parsed = LinkDocumentRequestSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    const { kind, id } = parsed.data;
    if (!(await ownsDocument(owner, kind, id))) return notFound(c);
    const updated = await linkDocumentTo(
      deps,
      owner,
      c.req.param('id'),
      kind,
      id,
    );
    return updated ? withEtag(c, updated) : notFound(c);
  });

  r.delete('/applications/:id/documents/:kind/:docId', async (c) => {
    const owner = await deps.owner(c);
    const kind = DocumentKindSchema.safeParse(c.req.param('kind'));
    if (!kind.success) return notFound(c);
    const updated = await unlinkDocumentFrom(
      deps,
      owner,
      c.req.param('id'),
      kind.data,
      c.req.param('docId'),
    );
    return updated ? withEtag(c, updated) : notFound(c);
  });

  /* What was sent (#125): the documents by id and the ask. Nothing is rendered
     or stored beyond the record. */
  r.put('/applications/:id/submission', async (c) => {
    const owner = await deps.owner(c);
    const parsed = SubmissionRequestSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    const run = await deps.runStore.get(parsed.data.run_id, owner);
    if (!run || run.status !== 'done') return notFound(c);
    if (
      parsed.data.cover_letter_id &&
      !(await deps.coverLetterStore.getById(owner, parsed.data.cover_letter_id))
    ) {
      return notFound(c);
    }
    let refused: string | undefined;
    const updated = await store.mutate(owner, c.req.param('id'), (current) => {
      const now = new Date();
      const result = recordSubmission(
        current,
        {
          ...parsed.data,
          ...(run.presentation?.template_id && {
            template_id: run.presentation.template_id,
          }),
          ...(run.content_language && { language: run.content_language }),
        },
        now,
      );
      if (!result.ok) {
        refused = result.reason;
        return 'unchanged';
      }
      const stamp = now.toISOString();
      return {
        next: result.next,
        put: [
          ...(result.stage_from
            ? [
                activityRecord(owner, current.id, stamp, {
                  kind: 'stage_changed',
                  from: result.stage_from,
                  to: 'applied',
                }),
              ]
            : []),
          activityRecord(owner, current.id, stamp, {
            kind: 'submitted',
            run_id: parsed.data.run_id,
            ...(parsed.data.cover_letter_id && {
              cover_letter_id: parsed.data.cover_letter_id,
            }),
          }),
        ],
      };
    });
    if (!updated) return notFound(c);
    if (refused)
      return c.json({ error: 'invalid_submission', reason: refused }, 400);
    return withEtag(c, updated);
  });

  r.delete('/applications/:id/submission', async (c) => {
    const owner = await deps.owner(c);
    const updated = await store.mutate(owner, c.req.param('id'), (current) => {
      if (!current.submission) return 'unchanged';
      const { submission: _gone, ...rest } = current;
      return {
        next: {
          ...rest,
          version: current.version + 1,
          updated_at: new Date().toISOString(),
        },
      };
    });
    return updated ? withEtag(c, updated) : notFound(c);
  });

  r.delete('/applications/:id', async (c) => {
    const owner = await deps.owner(c);
    const id = c.req.param('id');
    if (!(await store.get(owner, id))) return notFound(c);
    /* Rounds first (#126): an orphan left by a crash still carries the owner,
       so the account eraser finds it. */
    await deps.interviewRoundStore.removeForApplication(owner, id);
    await deps.reminderStore.removeForApplication(owner, id);
    const removed = await store.remove(owner, id);
    return removed ? c.body(null, 204) : notFound(c);
  });

  r.get('/applications/:id/activity', async (c) => {
    const owner = await deps.owner(c);
    const id = c.req.param('id');
    const query = PageQuerySchema.safeParse(c.req.query());
    if (!query.success) return invalid(c, query.error);
    /* A foreign application's log is as missing as the application. */
    if (!(await store.get(owner, id))) return notFound(c);
    const page = await store.listActivity(owner, id, query.data);
    return c.json(
      ActivityPageSchema.parse({
        ...page,
        items: page.items.map(toActivityEntry),
      }),
    );
  });

  /*
   * Notes change the log, not the application's details, so they do not move
   * its version: writing a note never invalidates an edit open in another
   * form. Adding one does move `updated_at`, which orders the board by the
   * latest activity.
   */
  r.post('/applications/:id/notes', async (c) => {
    const owner = await deps.owner(c);
    const parsed = NoteRequestSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    let note: ActivityRecord | undefined;

    const updated = await store.mutate(owner, c.req.param('id'), (current) => {
      if (current.note_count >= APPLICATION_LIMITS.notesPerApplication) {
        throw new ApplicationLimitError('notes');
      }
      const now = new Date().toISOString();
      note = activityRecord(owner, current.id, now, {
        kind: 'note',
        text: parsed.data.text,
      });
      return {
        next: {
          ...current,
          note_count: current.note_count + 1,
          updated_at: now,
        },
        put: [note],
      };
    });
    if (!updated || !note) return notFound(c);
    return c.json(toActivityEntry(note), 201);
  });

  r.patch('/applications/:id/notes/:noteId', async (c) => {
    const owner = await deps.owner(c);
    const id = c.req.param('id');
    const parsed = NoteRequestSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    const entry = await store.getActivity(owner, id, c.req.param('noteId'));
    if (!entry || entry.kind !== 'note') return notFound(c);

    const edited: ActivityRecord = {
      ...entry,
      text: parsed.data.text,
      edited_at: new Date().toISOString(),
    };
    const updated = await store.mutate(owner, id, (current) => ({
      next: current,
      put: [edited],
    }));
    return updated ? c.json(toActivityEntry(edited)) : notFound(c);
  });

  r.delete('/applications/:id/notes/:noteId', async (c) => {
    const owner = await deps.owner(c);
    const id = c.req.param('id');
    const entry = await store.getActivity(owner, id, c.req.param('noteId'));
    if (!entry || entry.kind !== 'note') return notFound(c);
    const updated = await store.mutate(owner, id, (current) => ({
      next: { ...current, note_count: Math.max(0, current.note_count - 1) },
      remove: [entry.id],
    }));
    return updated ? c.body(null, 204) : notFound(c);
  });

  return r;
}
