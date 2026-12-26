import { type Context } from 'hono';
import { streamSSE } from 'hono/streaming';
import { randomUUID } from 'node:crypto';
import {
  asResumeObject,
  applyEnrichment,
  attributedRoles,
  harvestAnswerBullets,
  careerProfileHasContent,
  seededProvenance,
  reconcileAttribution,
  resumeObjectToText,
  scoreAfterTailoring,
  type AnswerAttribution,
  type GapReport,
  type JobSpec,
  type SubmitAnswersRequest,
  type InterviewAnswer,
  type ResumeObject,
  type ResumePresentation,
  type RoleOption,
  type RunRecord,
  type TailoredResume,
  ModelBusyError,
  carryFromRecord,
  carryPresentation,
  presentationFromRecord,
} from '@resumegraph/core';
import {
  deriveQuestions,
  type DraftEvent,
  type WriterAnswer,
} from '@resumegraph/agents';
import type { ApiDeps } from '../../composition.js';
import { logFailedUsage, logUsage } from '../../usage-log.js';
import { devDetail } from '../../runtime.js';
import { sendDraft } from '../draft-stream.js';
import type { RunContext } from './context.js';

/**
 * The writer: the tailored resume streamed over SSE from an analyzed run, and
 * what the interview learned folded into the career record afterwards.
 */
export function runWriter(deps: ApiDeps, ctx: RunContext) {
  const { markFailed, runGrounding } = ctx;
  /**
   * Fold what the interview learned into the career record.
   *
   * Runs AFTER the tailored resume is stored and streamed, and swallows its own
   * failures: the candidate came for a resume, they have one, and a record that
   * missed one run is repaired by the next. A run must never fail because a
   * second aggregate was busy.
   *
   * Costs no model call. The bullets are the writer's own sentences, addressed
   * by the placements it already declared, and duplication is refused by a
   * normalized comparison against the one role each bullet belongs to.
   */
  async function enrichRecord(
    owner: string,
    runId: string,
    tailored: TailoredResume,
    answers: readonly WriterAnswer[],
    ctx: { grounding?: ResumeObject; label?: string },
  ): Promise<void> {
    try {
      const profile = await deps.careerProfileStore.get(owner);
      const now = new Date().toISOString();
      const source = {
        id: randomUUID(),
        kind: 'run' as const,
        label: ctx.label ?? `Interview on ${now.slice(0, 10)}`,
        ref: runId,
        added_at: now,
      };

      /*
       * No record yet, or one that says nothing: the resume just generated
       * BECOMES the record, exactly as written.
       *
       * There is nothing to merge against, so there is no plan, no conflict and
       * no review — the same reasoning `POST /career-profile/sources` uses for a
       * first source, and it costs no model call because this resume is already
       * structured.
       *
       * Worth knowing what is being kept: a tailored resume is shaped by the
       * posting it was written for — the headline mirrors that job title and the
       * summary argues for it. Seeding from it verbatim is the product decision,
       * and the record is editable afterwards.
       */
      if (!profile || !careerProfileHasContent(profile)) {
        await deps.careerProfileStore.put(
          {
            owner_id: owner,
            resume: asResumeObject(tailored.resume_object),
            sources: [...(profile?.sources ?? []), source],
            provenance: seededProvenance(
              asResumeObject(tailored.resume_object),
              source.id,
            ),
            evidence: profile?.evidence ?? [],
          },
          profile?.version ?? 0,
        );
        console.info('[enrich]', { run_id: runId, created: true });
        return;
      }

      if (!ctx.grounding) return;
      const attributions = new Map<string, AnswerAttribution | undefined>(
        answers.map((a) => [a.requirement_id, a.attribution]),
      );
      const harvested = harvestAnswerBullets(
        asResumeObject(tailored.resume_object),
        tailored.answer_placements,
        attributions,
        ctx.grounding,
      );
      if (harvested.length === 0) return;
      const result = applyEnrichment(profile, harvested, source);
      if (result.added.length === 0) return;

      const written = await deps.careerProfileStore.put(
        {
          owner_id: owner,
          resume: result.profile.resume,
          sources: result.profile.sources,
          provenance: result.profile.provenance,
          evidence: result.profile.evidence,
        },
        profile.version,
      );

      // Counts only. Never a bullet, an employer, or a requirement.
      console.info('[enrich]', {
        run_id: runId,
        added: result.added.length,
        duplicates: result.duplicates.length,
        unplaced: result.unplaced.length,
        conflict: !written.ok,
      });
    } catch (err) {
      await deps.reportFailure(err, {
        process: 'run.enrich',
        subjectId: runId,
        ownerId: owner,
      });
    }
  }

  /**
   * MERGED onto what the run already holds, keyed by requirement.
   *
   * A replace was right while this endpoint only ever ended a fresh
   * interview: there was nothing stored to lose. It stops being right the
   * moment a candidate answers a follow-up about a gap, because answers never
   * round-trip through the client — they are PII and no response carries them
   * — so the client physically cannot resend the original batch. Replacing
   * would quietly drop every answer from the first interview and re-run the
   * writer with less to work from than it had the first time.
   *
   * For a fresh interview there are no stored answers, so a merge IS a
   * replace and nothing about that path changes.
   */
  function mergeAnswers(
    held: readonly InterviewAnswer[] = [],
    added: readonly InterviewAnswer[],
  ): InterviewAnswer[] {
    const merged = [...held];
    for (const answer of added) {
      const at = merged.findIndex(
        (a) => a.requirement_id === answer.requirement_id,
      );
      if (at === -1) merged.push(answer);
      else merged[at] = answer;
    }
    return merged;
  }

  /** What a write needs that the request decided: the answers, merged. */
  interface Prepared {
    groundingResume: ResumeObject | undefined;
    writerAnswers: WriterAnswer[];
    storedAnswers: InterviewAnswer[];
    mergedAnswers: InterviewAnswer[];
    mergedWriterAnswers: WriterAnswer[];
  }

  /**
   * Everything before the writer runs: answers reconciled against the record
   * and merged onto what the run holds, and a first write marked `writing`.
   *
   * A run that already HAS a resume is not touched here: it stays as it is,
   * and usable, until the new version replaces it whole.
   *
   * `requested` is what this request adds; everything the run already holds is
   * merged under it, so an empty list rewrites from the stored answers alone —
   * which is what a retry is, and what a resume written in the background
   * (no interview, #171) is.
   */
  async function prepare(
    owner: string,
    run: RunRecord,
    jobSpec: JobSpec,
    gapReport: GapReport,
    requested: SubmitAnswersRequest['answers'],
  ): Promise<Prepared> {
    const groundingResume = await runGrounding(owner, run);
    const questions = deriveQuestions(gapReport, jobSpec, groundingResume);
    const questionById = new Map(questions.map((q) => [q.requirement_id, q]));
    const roles = questions[0]?.role_options ?? [];

    const byKey = new Map(roles.map((role) => [role.role_key, role]));
    const writerAnswers: WriterAnswer[] = requested.map((a) => {
      const attribution =
        a.attribution && groundingResume
          ? reconcileAttribution(a.attribution, groundingResume)
          : a.attribution;
      /*
       * Resolved once, here, and carried on the run from now on. Every later
       * reader — the writer, the cover letter, the review — needs the label
       * rather than the key, and re-resolving it later against a record the
       * owner has edited since would show them a choice they never made.
       */
      const named = attributedRoles(attribution)
        .map((key) => byKey.get(key))
        .filter((role): role is RoleOption => role !== undefined);
      return {
        requirement_id: a.requirement_id,
        question: questionById.get(a.requirement_id)?.question ?? '',
        answer: a.answer,
        attribution,
        roles: named,
      };
    });
    const storedAnswers: InterviewAnswer[] = writerAnswers.map(
      ({ requirement_id, question, answer, attribution, roles: named }) => ({
        requirement_id,
        question,
        answer,
        ...(attribution ? { attribution } : {}),
        ...(named && named.length > 0 ? { attributed_roles: [...named] } : {}),
      }),
    );

    const mergedAnswers = mergeAnswers(run.answers, storedAnswers);

    /* The same set the writer receives, in the shape it takes. Rebuilt from
       the merged record rather than from this request, so an answer stored by
       an earlier interview reaches the writer with its attribution intact. */
    const mergedWriterAnswers: WriterAnswer[] = mergedAnswers.map((a) => ({
      requirement_id: a.requirement_id,
      question: a.question,
      answer: a.answer,
      ...(a.attribution ? { attribution: a.attribution } : {}),
      ...(a.attributed_roles ? { roles: [...a.attributed_roles] } : {}),
    }));

    if (!run.result) {
      await deps.runStore.update(run.run_id, owner, {
        status: 'writing',
        answers: mergedAnswers,
      });
    }
    return {
      groundingResume,
      writerAnswers,
      storedAnswers,
      mergedAnswers,
      mergedWriterAnswers,
    };
  }

  /**
   * The writer itself: the resume written and stored, and the record
   * enriched. Answers the result and its match, or null when the writer
   * produced none; throws on failure — the caller decides how its client hears
   * of either. `enrichAll` hands the career record every answer rather than
   * only this request's: a retry's answers never reached it, and enrichment
   * skips the ones it already has.
   */
  async function produce(
    owner: string,
    run: RunRecord,
    jobSpec: JobSpec,
    gapReport: GapReport,
    prepared: Prepared,
    enrichAll: boolean,
    onDraft: (event: DraftEvent) => Promise<void>,
  ): Promise<{ tailored: TailoredResume; score: number } | null> {
    const {
      groundingResume,
      writerAnswers,
      mergedAnswers,
      mergedWriterAnswers,
    } = prepared;
    let tailored: TailoredResume | undefined;
    let presentation: ResumePresentation | undefined;
    let answers = mergedAnswers;
    for await (const ev of deps.pipeline.write({
      resume_text: run.resume_text,
      job_spec: jobSpec,
      gap_report: gapReport,
      /* Everything the run knows, not only what this request carried:
             a follow-up about one gap must not cost the resume the answers
             that produced it. */
      answers: mergedWriterAnswers,
      grounding: groundingResume,
    })) {
      if (ev.type !== 'result') {
        await onDraft(ev);
      } else {
        tailored = ev.tailored;
        logUsage({ run_id: run.run_id }, ev.usage.node, ev.usage);
      }
    }

    if (tailored) {
      /*
       * Rewriting a finished resume: the run is read AGAIN, because it stayed
       * usable all along. Edits saved and answers given while the writer
       * worked are the ones that count, and the edits move from the text they
       * were made on to the new one. Nothing was stored until now, so a
       * failure anywhere above leaves the resume exactly as it was.
       */
      const held = run.result
        ? await deps.runStore.get(run.run_id, owner)
        : run;
      if (run.result) {
        answers = mergeAnswers(held?.answers, prepared.storedAnswers);
      }

      /*
       * A resume written FROM the career record keeps what the writer
       * cannot express of it: the person's contact details and links, and
       * the sections they wrote themselves. Deterministic, after the model,
       * and composing nothing — see `carryFromRecord`. The sections arrive
       * as the editor's own additions, so they are editable like any other,
       * and are only seeded when the candidate has not designed this
       * document yet.
       */
      if (run.resume_source === 'career_profile' && groundingResume) {
        const carried = carryFromRecord(groundingResume, tailored);
        tailored = carried.result;
        if (!held?.presentation && carried.edits.length > 0) {
          presentation = presentationFromRecord(carried.edits, new Date());
        }
      }
      if (run.result && held?.result && held.presentation) {
        presentation = carryPresentation(
          held.result,
          held.presentation,
          tailored,
        );
      }
      await deps.runStore.update(run.run_id, owner, {
        status: 'done',
        result: tailored,
        ...(run.result && { answers }),
        ...(presentation && { presentation }),
      });
      await deps.resolveFailure(owner, run.run_id, 'run.write');

      // The record hears what the interview learned. After the result is
      // stored, so a failure here costs the candidate nothing.
      await enrichRecord(
        owner,
        run.run_id,
        tailored,
        enrichAll ? mergedWriterAnswers : writerAnswers,
        {
          grounding: groundingResume,
          label: run.job_spec?.title,
        },
      );
      return {
        tailored,
        score: scoreAfterTailoring({
          jobSpec,
          gapReport,
          answers,
          stillMissing: tailored.still_missing,
          tailoredText: resumeObjectToText(
            asResumeObject(tailored.resume_object),
          ),
        }),
      };
    }
    return null;
  }

  /**
   * A failed write: reported and audited for retry. A run with no resume yet
   * is marked failed and retried from what it stores. A finished one is left
   * finished — its new answers were never stored, so they are sent again.
   */
  async function failWrite(owner: string, run: RunRecord, err: unknown) {
    logFailedUsage({ run_id: run.run_id }, err);
    await deps.reportFailure(err, {
      process: 'run.write',
      subjectId: run.run_id,
      ownerId: owner,
      retry: run.result ? 'resend' : 'server',
    });
    if (!run.result) await markFailed(run.run_id, owner);
  }

  /**
   * The rewrite, streamed over SSE, from a run that has been analyzed — the
   * app's interview path, watched as it is written.
   */
  async function rewrite(
    c: Context,
    owner: string,
    run: RunRecord,
    jobSpec: JobSpec,
    gapReport: GapReport,
    requested: SubmitAnswersRequest['answers'],
    enrichAll: boolean,
  ): Promise<Response> {
    const prepared = await prepare(owner, run, jobSpec, gapReport, requested);
    return streamSSE(c, async (stream) => {
      /* Reported and audited for retry — then told. */
      const fail = async (err: unknown, code: string) => {
        await failWrite(owner, run, err);
        await stream.writeSSE({
          event: 'error',
          data:
            err instanceof ModelBusyError
              ? 'model_busy'
              : (devDetail(err) ?? code),
        });
      };
      try {
        const out = await produce(
          owner,
          run,
          jobSpec,
          gapReport,
          prepared,
          enrichAll,
          (event) => sendDraft(stream, event),
        );
        if (out) {
          await stream.writeSSE({
            event: 'result',
            data: JSON.stringify(out.tailored),
          });
          /*
           * The tailored resume's match, as its own event (#27).
           *
           * Deliberately NOT folded into the `result` payload: that frame is a
           * serialized `TailoredResume`, which is the writer's MODEL-OUTPUT
           * schema. A server-computed number inside it would mean either asking
           * the model for a field it must not produce, or sending a shape that
           * no longer matches its own type.
           *
           * Sent after `result` so a client that does not know this event name
           * has already finished the run by the time it arrives — and
           * `parseSse` ignores unknown events anyway. Derived, so no LLM call.
           */
          await stream.writeSSE({ event: 'score', data: String(out.score) });
        } else {
          // Left as `writing`, this run would never settle.
          await fail(new Error('the writer produced no result'), 'no_result');
        }
      } catch (err) {
        await fail(err, 'write_failed');
      }
    });
  }

  /**
   * The same write, unwatched (#171): no interview and no stream — the resume
   * is written from the career record alone, stored, and answered once. A
   * failure is reported and marks the run failed, exactly as a streamed one
   * does; the run's page offers the retry.
   */
  async function writeUnattended(
    owner: string,
    run: RunRecord,
    jobSpec: JobSpec,
    gapReport: GapReport,
  ): Promise<{ tailored: TailoredResume; score: number } | { error: unknown }> {
    const prepared = await prepare(owner, run, jobSpec, gapReport, []);
    try {
      const out = await produce(
        owner,
        run,
        jobSpec,
        gapReport,
        prepared,
        true,
        async () => undefined,
      );
      if (out) return out;
      throw new Error('the writer produced no result');
    } catch (error) {
      await failWrite(owner, run, error);
      return { error };
    }
  }

  return { rewrite, writeUnattended };
}
