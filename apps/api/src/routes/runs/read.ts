import { Hono } from 'hono';
import {
  deriveMatchScoreAfter,
  deriveRequirementCoverage,
  deriveRequirementOutcomes,
  RUN_PAGE_MAX,
  summarizeJob,
  unclosedGaps,
  type Question,
  type ResumeObject,
  type RunRecord,
  type RunJobView,
  type RunView,
} from '@resumegraph/core';
import { notFound } from '../http.js';
import { deriveQuestions } from '@resumegraph/agents';
import type { ApiDeps } from '../../composition.js';
import type { RunContext } from './context.js';

/**
 * The questions this run still has for its owner, if any.
 *
 * TWO cases, one field, because to a client they are the same thing —
 * questions whose answers would change the resume:
 *
 * 1. A waiting interview, so it can be picked up again.
 * 2. A FINISHED resume carrying gaps nobody was ever asked about. The writer
 *    reported them unevidenced and refused to invent them, which is the product
 *    working exactly as intended; leaving the candidate a list they cannot act
 *    on is not.
 *
 * `unclosedGaps` drops anything already answered, so case 2 empties out as it
 * is used rather than inviting somebody to re-answer the same question until
 * the model relents — the one loop a product that refuses to invent experience
 * must not offer.
 *
 * Derived from the stored gap report either way. No model call, so none of this
 * changes what a run costs.
 */
async function questionsStillOpen(
  run: RunRecord,
  grounding: () => Promise<ResumeObject | undefined>,
): Promise<{ questions?: Question[] }> {
  const { job_spec: jobSpec, gap_report: gapReport } = run;
  if (!jobSpec || !gapReport) return {};

  const questions = deriveQuestions(gapReport, jobSpec, await grounding());
  if (run.status === 'awaiting_answers') return { questions };
  if (run.status !== 'done' || !run.result) return {};

  const open = new Set(
    unclosedGaps({
      jobSpec,
      answers: run.answers ?? [],
      stillMissing: run.result.still_missing,
    }),
  );
  const followUps = questions.filter((q) => open.has(q.requirement_id));
  return followUps.length > 0 ? { questions: followUps } : {};
}

/** Reading runs: the owner's list, one run's state, and the posting it was tailored against. */
export function registerReadRoutes(
  r: Hono,
  deps: ApiDeps,
  ctx: RunContext,
): void {
  const { runGrounding, failureOf } = ctx;
  // GET /runs — owner-scoped list of the caller's runs, summaries only.
  /*
   * GET /runs — the owner's summaries, newest first. With `?limit=` it answers
   * one page, `{ items, next_cursor }`; without, the whole array, as it always
   * has. Either way it reads stored summaries, never the documents.
   */
  r.get('/runs', async (c) => {
    const owner = await deps.owner(c);
    const limit = c.req.query('limit');
    if (limit === undefined) {
      return c.json(await deps.runStore.listByOwner(owner));
    }
    const size = Number(limit);
    if (!Number.isInteger(size) || size < 1 || size > RUN_PAGE_MAX) {
      return c.json({ error: 'invalid_request' }, 400);
    }
    return c.json(
      await deps.runStore.listPageByOwner(owner, {
        limit: size,
        cursor: c.req.query('cursor'),
      }),
    );
  });

  // GET /runs/:id — owner-scoped status + result, never resume text.
  r.get('/runs/:id', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run) return notFound(c);
    const coverage = deriveRequirementCoverage(run);
    /*
     * Computed here rather than inside the literal below, because narrowing
     * `run.job_spec` does not survive into a closure and the alternative was
     * asserting it away.
     */
    const [openQuestions, failure] = await Promise.all([
      questionsStillOpen(run, () => runGrounding(owner, run)),
      run.status === 'failed' ? failureOf(owner, run) : undefined,
    ]);
    const view: RunView = {
      run_id: run.run_id,
      status: run.status,
      ...(failure && { failure }),
      // The original resume's match, and — once there is a tailored resume —
      // the tailored one's. Derived on read, so a run finished before #27
      // existed carries it too, with no migration and no backfill.
      match_score: run.gap_report?.match_score,
      match_score_after: deriveMatchScoreAfter(run),
      result: run.result,
      // Beside the result, never over it: `result.resume_object` stays exactly
      // what the writer produced, so an edit is reversible and the grounding
      // record survives. Absent until the owner designs the resume.
      presentation: run.presentation,
      // When this run last moved. The candidate holding ten of these is asking
      // which one is current, and only the record could answer that.
      updated_at: run.updated_at,
      /* And when it was made, which is what an unnamed document started from a
         blank page is titled by. Without it this screen would have to title
         such a document from `updated_at` and rename it on every edit. */
      created_at: run.created_at,
      /*
       * What the resume was built against, for ANY run whose posting was
       * parsed.
       *
       * This used to be sent only alongside a waiting interview, which left the
       * finished-resume screen unable to name the job it was tailored for — the
       * one place the answer matters most. It describes the POSTING, so
       * widening it exposes no personal data.
       */
      ...(run.job_spec ? { job: summarizeJob(run.job_spec) } : {}),
      /*
       * Where this document came from, stated rather than left to be inferred
       * from the absence of `job` above. The two say the same thing today, and
       * one of them says it on purpose.
       */
      origin: run.job_text === undefined ? 'scratch' : 'tailored',
      ...(run.funded_by && { funded_by: run.funded_by }),
      ...(run.unattended && { unattended: true as const }),
      /*
       * The name its owner gave it. Spread rather than assigned, so a document
       * that has not been named sends no key at all — absent is what every
       * surface reads as "derive the title from the origin", and a present
       * `undefined` would be a second way of saying it.
       */
      ...(run.name ? { name: run.name } : {}),
      /*
       * Requirement coverage, derived on read from the audit the run already
       * stored — no model call, and every finished run carries it without a
       * backfill. Absent until there is a tailored resume to describe.
       */
      ...(coverage
        ? {
            requirements_total: coverage.total,
            requirements_evidenced: coverage.evidenced,
          }
        : {}),
      /*
       * The questions this run still has for the candidate.
       *
       * TWO cases, one field, because to the client they are the same thing —
       * questions whose answers would change the resume:
       *
       * 1. A waiting interview, picked up again.
       * 2. A FINISHED resume with gaps nobody was ever asked about. The writer
       *    reported them unevidenced and refused to invent them, which is the
       *    product working; leaving the candidate a list they cannot act on is
       *    not. `unclosedGaps` excludes anything already answered, so the offer
       *    empties out instead of inviting somebody to re-answer until the
       *    model relents.
       *
       * Derived either way — `deriveQuestions` reads the stored gap report and
       * costs no model call — so this adds nothing to the price of a run.
       */
      ...openQuestions,
    };
    return c.json(view);
  });

  /*
   * GET /runs/:id/job — the posting this run was tailored against.
   *
   * SEPARATE from `GET /runs/:id` on purpose. The preview, the editor and the
   * interview all fetch the run; a posting is unbounded free text, and every
   * one of those fetches would otherwise carry it and throw it away. This is
   * fetched when somebody actually opens the posting.
   *
   * Owner-scoped through the same `runStore.get` as every other run read, and
   * a run owned by somebody else is indistinguishable from one that does not
   * exist. A document started from a blank page has no posting, and says so
   * rather than answering with an empty one.
   *
   * Makes NO model call and meters NOTHING: the posting, the job spec and the
   * audit are already stored, and the outcomes are a pure derivation over them.
   * It is therefore not a billable endpoint and does not fall under the #8 gate.
   *
   * No span is opened here. `RunStore` is already wrapped by the composition
   * root's decorator, which records the collection and the operation and never
   * an argument — so there is no path by which posting text, a requirement or a
   * keyword could reach telemetry.
   */
  r.get('/runs/:id/job', async (c) => {
    const owner = await deps.owner(c);
    const run = await deps.runStore.get(c.req.param('id'), owner);
    if (!run) return notFound(c);
    /*
     * `job_text` is what makes a run tailored — `origin` is derived from its
     * absence — so a run without one has no posting to show. 404 rather than an
     * empty body: there is no posting resource here, and an empty string would
     * render as a blank dialog that looks like a failure.
     */
    if (run.job_text === undefined) return c.json({ error: 'no_posting' }, 404);

    /*
     * Outcomes are derived from the audit, so a run whose posting was never
     * analyzed — one still in `analyzing` — has none. The posting itself is
     * still worth showing, so this reads as "nothing marked yet" rather than as
     * an error.
     */
    const outcomes = deriveRequirementOutcomes(run) ?? [];
    const view: RunJobView = {
      run_id: run.run_id,
      text: run.job_text,
      title: run.job_spec?.title ?? '',
      company: run.job_spec?.company ?? '',
      seniority: run.job_spec?.seniority ?? '',
      requirements: outcomes.map((o) => ({
        requirement_id: o.requirement_id,
        // Empty when the audit scored an id the spec does not carry. The
        // outcome still counts — it simply has nothing to show or mark.
        text: o.requirement?.text ?? '',
        priority: o.requirement?.priority ?? 'nice_to_have',
        keywords: o.requirement?.keywords ?? [],
        evidence: o.evidence,
        covered: o.covered,
      })),
    };
    return c.json(view);
  });
}
