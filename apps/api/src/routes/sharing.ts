import { Hono } from 'hono';
import { randomBytes } from 'node:crypto';
import {
  BRAND_WATERMARK,
  LinkIdSchema,
  exportWatermarks,
  publicCopy,
  toPublishedScores,
  ShareRequestSchema,
  toShareStatus,
  toShareSummary,
  type PublicResumeView,
  type SharedResume,
} from '@resumegraph/core';
import type { ApiDeps } from '../composition.js';
import { invalidRequest, readBody, notFound } from './http.js';

/** 128 random bits as 22 base64url characters: a URL space no one can walk. */
const newLinkId = (): string => randomBytes(16).toString('base64url');

/**
 * The owner's side of a share link (`public-resume-link`, #142): take, re-take
 * and drop the frozen copy of one run, and read its count.
 *
 * No model call and no allowance: copying a document is a single write.
 */
export function sharingRoutes(deps: ApiDeps): Hono {
  const r = new Hono();
  const shares = deps.sharedResumeStore;

  r.get('/shares', async (c) => {
    const owner = await deps.owner(c);
    const all = await shares.listByOwner(owner);
    return c.json({ shares: all.map(toShareSummary) });
  });

  r.get('/runs/:id/share', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run) return notFound(c);
    const share = await shares.getByRun(owner, run.run_id);
    if (!share) return c.json({ error: 'not_shared' }, 404);
    return c.json(toShareStatus(share, run.updated_at));
  });

  /*
   * Creates the link, or replaces its copy with the resume as it is now. The
   * link id, the count and the creation time survive a replacement: updating a
   * link must not break the URL the candidate already sent.
   */
  r.put('/runs/:id/share', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run) return notFound(c);
    if (!run.result) return c.json({ error: 'not_finished' }, 409);

    const parsed = await readBody(c, ShareRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);

    // The finished resume, minus what the owner withheld; a draft whose edits
    // no longer produce a resume is refused rather than published.
    let copy: ReturnType<typeof publicCopy>;
    try {
      copy = publicCopy(run.result, run.presentation, parsed.data.visibility);
    } catch {
      return c.json({ error: 'invalid_presentation' }, 409);
    }
    const { resume, presentation } = copy;

    const now = new Date().toISOString();
    const existing = await shares.getByRun(owner, run.run_id);
    const share: SharedResume = {
      link_id: existing?.link_id ?? newLinkId(),
      owner_id: owner,
      run_id: run.run_id,
      resume,
      ...(presentation && { presentation }),
      visibility: parsed.data.visibility,
      created_at: existing?.created_at ?? now,
      updated_at: now,
      source_updated_at: run.updated_at ?? now,
      view_count: existing?.view_count ?? 0,
      ...(existing?.last_viewed_at && {
        last_viewed_at: existing.last_viewed_at,
      }),
      ...(run.funded_by && { funded_by: run.funded_by }),
    };
    await shares.put(share);
    return c.json(toShareStatus(share, run.updated_at));
  });

  /* Revocation is the delete: nothing is left for the link to serve. */
  r.delete('/runs/:id/share', async (c) => {
    const owner = await deps.owner(c);
    await shares.removeByRun(owner, c.req.param('id'));
    return c.body(null, 204);
  });

  return r;
}

/**
 * What a stranger with the link may read: the copy's resume and design, and
 * nothing that names the owner's account, the run, or the count.
 *
 * Mounted beside the owner-scoped routes but never resolving an owner. App
 * Check exempts `/public/` (a recruiter's browser has no attestation); the
 * per-address limit is what bounds it.
 */
export function publicRoutes(deps: ApiDeps): Hono {
  const r = new Hono();
  const shares = deps.sharedResumeStore;

  /* A response a crawler reached by some other route is not indexed either. */
  r.use('/public/*', async (c, next) => {
    await next();
    c.header('X-Robots-Tag', 'noindex, nofollow, noarchive');
  });

  /*
   * The owner's published scores (#146), read now rather than frozen with the
   * copy: withdrawing one takes it off every link at once. A read that fails
   * shows the resume without them rather than no resume.
   */
  async function publishedScores(owner: string, link: string) {
    try {
      return toPublishedScores(
        await deps.assessmentResultStore.listPublic(owner),
      );
    } catch (error) {
      await deps.reportFailure(error, {
        process: 'store.read',
        step: 'assessment_results',
        subjectId: link,
      });
      return [];
    }
  }

  /*
   * The brand mark (#169), by the rule the file follows: the owner's plan read
   * now (an upgrade clears every link at once, a lapse marks them) and the
   * resume's funding, copied onto the share. A plan that cannot be read draws
   * the mark — the page still shows, and a failed read is never a clean page
   * to print.
   */
  async function ownerWatermarks(share: SharedResume) {
    const { owner_id: owner, link_id: link, funded_by: fundedBy } = share;
    try {
      return [
        ...exportWatermarks((await deps.usageView(owner)).plan, fundedBy),
      ];
    } catch (error) {
      await deps.reportFailure(error, {
        process: 'store.read',
        step: 'owner_plan',
        subjectId: link,
      });
      return [BRAND_WATERMARK];
    }
  }

  /* An id that cannot be a link is answered like a revoked one, unread. */
  const linkOf = (raw: string) => LinkIdSchema.safeParse(raw).data;

  r.get('/public/resumes/:link', async (c) => {
    await deps.publicLimit(c, 'public_read');
    const link = linkOf(c.req.param('link'));
    let share: SharedResume | null = null;
    try {
      share = link ? await shares.getByLink(link) : null;
    } catch (error) {
      // A copy a later schema no longer reads: reported, and the owner re-shares.
      await deps.reportFailure(error, {
        process: 'store.read',
        step: 'shared_resume',
        subjectId: link,
      });
    }
    if (!share) return notFound(c);
    const view: PublicResumeView = {
      resume: share.resume,
      ...(share.presentation && { presentation: share.presentation }),
      assessments: await publishedScores(share.owner_id, share.link_id),
      watermarks: await ownerWatermarks(share),
    };
    return c.json(view);
  });

  r.post('/public/resumes/:link/views', async (c) => {
    await deps.publicLimit(c, 'public_view');
    const link = linkOf(c.req.param('link'));
    const counted = link
      ? await shares.countView(link, new Date().toISOString())
      : false;
    return counted ? c.body(null, 204) : notFound(c);
  });

  return r;
}
