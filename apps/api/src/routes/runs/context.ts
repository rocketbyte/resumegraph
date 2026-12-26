import { type Context } from 'hono';
import {
  careerProfileHasContent,
  GUEST_LIMITS,
  GuestLimitError,
  rolesAsGrounding,
  type ResumeObject,
  type RunFailure,
  type RunRecord,
} from '@resumegraph/core';
import type { ApiDeps } from '../../composition.js';
import { callerIsGuest } from '../../auth.js';

/** A career record may hold only a summary or skills: it then names no role. */
export const hasRoles = (record: ResumeObject | undefined): boolean =>
  (record?.experience.length ?? 0) > 0;

/**
 * What every runs route shares (#156): the allowance a run draws, how a failed
 * run is marked, how a read the route can do without degrades, the record an
 * interview attributes answers to, and where a failed run stopped.
 */
export function runContext(deps: ApiDeps) {
  /*
   * A tailoring run's allowance. A guest (#117) is first held to their
   * network's hourly limit and the day's guest budget, then to one tailored
   * resume for the account's lifetime — checked in the reservation's own
   * transaction.
   */
  async function reserveRun(c: Context, owner: string) {
    if (!callerIsGuest(c)) return deps.meter.reserve(owner);
    await deps.guestLimit(c, 'run');
    const reservation = await deps.meter.reserve(owner, 'run', {
      ceiling: GUEST_LIMITS.tailored_resumes,
    });
    if (!reservation) throw new GuestLimitError('run');
    return reservation;
  }

  /*
   * A run that failed is marked so, and if even that write fails it is
   * reported: a run left `writing` or `analyzing` never settles, and nobody
   * would know why.
   */
  const markFailed = (runId: string, owner: string): Promise<void> =>
    deps.runStore.update(runId, owner, { status: 'failed' }).then(
      () => undefined,
      (error: unknown) =>
        void deps.reportFailure(error, {
          process: 'run.mark_failed',
          subjectId: runId,
          ownerId: owner,
        }),
    );

  /* A read the route can do without, degraded to nothing — and reported. */
  const degraded =
    (step: string) =>
    (error: unknown): null => {
      void deps.reportFailure(error, { process: 'store.read', step });
      return null;
    };

  /**
   * The structured record an interview can attribute answers to.
   *
   * The career profile is the only structured resume that exists before the
   * writer runs — `resume_text` is a blob, and structuring it would be a model
   * call `profile-ingestion` already meters as its own allowance, so spending
   * one here would charge a tailoring run for an ingestion.
   *
   * No record, or an empty one, yields nothing: the interview then offers no
   * roles, and every answer stays unplaced. That is the honest state rather than
   * a broken one — placement is what having a record buys.
   */
  async function grounding(owner: string): Promise<ResumeObject | undefined> {
    const profile = await deps.careerProfileStore
      .get(owner)
      .catch(degraded('career_profile'));
    if (!profile || !careerProfileHasContent(profile)) return undefined;
    return profile.resume;
  }

  /** The roles the analyst read in the resume; none when a record names them. */
  function rolesInReport(
    report: RunRecord['gap_report'],
  ): ResumeObject | undefined {
    const roles = report?.roles ?? [];
    return roles.length > 0 ? rolesAsGrounding(roles) : undefined;
  }

  /**
   * The roles THIS run's answers can be attributed to.
   *
   * The career record when there is one — attribution, placement and the
   * record's enrichment all key against it. Without one, the roles the analyst
   * read in the uploaded resume (#140): a first tailoring, or a guest's, then
   * asks where an answer happened like any other, and the writer places it
   * under the employer the candidate named. A run analysed before the analyst
   * named roles has none, and its answers stay unplaced as they always were.
   */
  async function runGrounding(
    owner: string,
    run: Pick<RunRecord, 'gap_report'>,
  ): Promise<ResumeObject | undefined> {
    const record = await grounding(owner);
    return hasRoles(record) ? record : rolesInReport(run.gap_report);
  }

  /**
   * Where a failed run stopped. The step is read from the run itself — a run
   * with a gap report got past analysis — so it holds even when the audit
   * record is missing or expired; the record only adds the report's reference.
   */
  async function failureOf(owner: string, run: RunRecord): Promise<RunFailure> {
    const step = run.gap_report ? 'write' : 'analyze';
    const record = await deps.failureLog
      .latestOpen(owner, run.run_id, [
        step === 'write' ? 'run.write' : 'run.analyze',
      ])
      .catch(degraded('failure_log'));
    return {
      step,
      ...(record?.sentry_event_id && { reference: record.sentry_event_id }),
    };
  }

  return {
    reserveRun,
    markFailed,
    degraded,
    grounding,
    rolesInReport,
    runGrounding,
    failureOf,
  };
}

export type RunContext = ReturnType<typeof runContext>;
