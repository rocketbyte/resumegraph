import {
  TailoredResumeSchema,
  asResumeObject,
  enforceBulletBudget,
  groundLocations,
  groundSkills,
  keepTitles,
  leadWithProof,
  ownHeadline,
  placementViolations,
  qualitySignals,
  rolesLeftOut,
  roomForMore,
  dropOversight,
  tidySkills,
  unplacedAnswers,
  unsupportedClaims,
  type AnswerAttribution,
  type GapReport,
  type JobSpec,
  type ResumeObject,
  type TailoredResume,
} from '@resumegraph/core';
import { callWithRepair, type DraftEvent } from '../structured.js';
import { aiStep, CORRECTIONS } from '../ai-steps.js';
import { writerMessages, type WriterAnswer } from '../prompts.js';
import { nodeSpan, usageAttributes } from '../node-span.js';
import type { PipelineDeps } from '../state.js';
import type { NodeUsage } from '../step-usage.js';

export interface WriterInput {
  resume_text: string;
  job_spec: JobSpec;
  gap_report: GapReport;
  answers: WriterAnswer[];
  /**
   * The structured record the run is grounded in, when there is one.
   *
   * Only placement needs it: a role key means nothing without the resume it was
   * minted against. Absent means no answer could carry a role, so there is
   * nothing to check and the check is skipped rather than failed.
   */
  grounding?: ResumeObject;
}

export interface WriterOutput {
  result: TailoredResume;
  usage: NodeUsage;
}

/**
 * `writer`: rewrite grounded only in the resume + answers, emitting the structured
 * `TailoredResume`. When `onDraft` is supplied it streams incremental text during
 * the rewrite (the final validated value is still returned).
 *
 * The reported unit of work encloses the WHOLE call, not just its start. This is
 * the longest and most expensive step in the product, and a span that ended when
 * streaming began would report the one number nobody needs.
 *
 * The placement check runs on the validated value, inside the repair budget this
 * node already has. A declared placement the candidate's attribution does not
 * support goes back rather than being persisted, because the tailored resume is
 * what `profile-ingestion` later folds into the career record — a bullet filed
 * under the wrong employer here becomes a fact about the candidate's life there,
 * and that record has no TTL.
 */
export function makeWriter(deps: PipelineDeps) {
  return async (
    input: WriterInput,
    onDraft?: (event: DraftEvent) => void,
  ): Promise<WriterOutput> => {
    const step = aiStep('writer', deps.steps);
    const grounding = input.grounding;
    const attributions = new Map<string, AnswerAttribution | undefined>(
      input.answers.map((a) => [a.requirement_id, a.attribution]),
    );

    /* What the candidate stated: every fact the writer states must be here. */
    const claimSources = {
      resumeText: input.resume_text,
      answers: input.answers.map((a) => a.answer),
      grounding,
      keywords: input.job_spec.requirements.flatMap((r) => r.keywords),
    };

    const answered = new Set(input.answers.map((a) => a.requirement_id));
    const proven = input.job_spec.requirements.filter(
      (r) =>
        r.priority === 'must_have' &&
        (answered.has(r.id) ||
          input.gap_report.matches.some(
            (m) => m.requirement_id === r.id && m.evidence !== 'none',
          )),
    );

    return nodeSpan(deps, 'writer', step.model, async (span) => {
      let drafts = 0;
      let rejected = 0;
      let rolesAskedFor = 0;
      /* Once each: an answer that only says "never" has no bullet to become. */
      const askedToPlace = new Set<string>();
      /* Per kind, summed across attempts — what the model tried to invent. */
      const unsupported: Record<string, number> = {};
      const { value, usage } = await callWithRepair(
        deps.llm,
        TailoredResumeSchema,
        writerMessages(
          input.job_spec,
          input.gap_report,
          input.answers,
          input.resume_text,
          deps.steps,
        ),
        step,
        {
          maxRepairs: deps.repairAttempts,
          onDraft,
          verify:
            /*
             * ONE correction for every honesty rule, so a response with a
             * misplaced answer AND an invented figure costs one repair, not two.
             * Style alone is measured below, except a first-person word.
             */
            (tailored) => {
              const complaints: string[] = [];
              if (grounding) {
                const violations = placementViolations(
                  /*
                   * Widened: the writer's schema omits `custom_sections` so the
                   * model cannot emit a section it did not ground, while every
                   * consumer takes the full resume. A written resume has none.
                   */
                  asResumeObject(tailored.resume_object),
                  tailored.answer_placements,
                  attributions,
                  grounding,
                );
                rejected += violations.length;
                if (violations.length > 0)
                  complaints.push(CORRECTIONS.misplaced(violations));
              }
              const claims = unsupportedClaims(
                tailored.resume_object,
                claimSources,
              );
              for (const [kind, where] of Object.entries(claims)) {
                unsupported[kind] = (unsupported[kind] ?? 0) + where.length;
              }
              const correction = CORRECTIONS.unsupported(claims);
              if (correction) complaints.push(correction);
              return complaints.length > 0 ? complaints.join('\n\n') : null;
            },
          /*
           * A resume without an old internship, or with a stray "my", is worth
           * having: these are asked for, and never fail the run.
           */
          improve: (tailored) => {
            const requests: string[] = [];
            if (grounding) {
              const leftOut = rolesLeftOut(
                tailored.resume_object,
                input.resume_text,
                grounding,
              );
              rolesAskedFor += leftOut;
              if (leftOut > 0) requests.push(CORRECTIONS.rolesLeftOut(leftOut));
              const unplaced = unplacedAnswers(
                asResumeObject(tailored.resume_object),
                tailored.answer_placements,
                attributions,
                grounding,
              ).filter((id) => !askedToPlace.has(id));
              unplaced.forEach((id) => askedToPlace.add(id));
              if (unplaced.length > 0)
                requests.push(CORRECTIONS.unplaced(unplaced));
            }
            const { first_person } = qualitySignals(
              tailored.resume_object,
              input.job_spec,
            );
            if (first_person > 0) requests.push(CORRECTIONS.firstPerson);
            // The first draft only: a later one would go to the dearer model.
            if (++drafts === 1) {
              const { roles, unproven } = roomForMore(
                tailored.resume_object,
                input.resume_text,
                proven,
              );
              if (roles.length + unproven.length > 0)
                requests.push(CORRECTIONS.thin(roles, unproven));
            }
            return requests.length > 0 ? requests.join('\n\n') : null;
          },
        },
      );

      const { tailored: budgeted, trimmed } = enforceBulletBudget(
        leadWithProof(value, input.job_spec),
      );
      const { resume: grounded, dropped } = groundSkills(
        groundLocations(
          grounding
            ? keepTitles(budgeted.resume_object, input.resume_text, grounding)
            : budgeted.resume_object,
          input.resume_text,
        ),
        claimSources,
      );
      const result = {
        ...budgeted,
        resume_object: dropOversight(
          tidySkills(ownHeadline(grounded, input.job_spec.title)),
        ),
      };
      const signals = qualitySignals(result.resume_object, input.job_spec);

      span.setAttributes({
        ...usageAttributes(usage),
        'cvgs.answers': input.answers.length,
        'cvgs.still_missing': result.still_missing.length,
        // Counts only — never an employer, a requirement, or a bullet.
        'cvgs.placements': result.answer_placements.length,
        'cvgs.placements_rejected': rejected,
        'cvgs.roles_asked_for': rolesAskedFor,
        'cvgs.unsourced_figures': unsupported['figures'] ?? 0,
        'cvgs.unknown_employers': unsupported['employers'] ?? 0,
        'cvgs.unsupported_titles': unsupported['titles'] ?? 0,
        'cvgs.unsupported_dates': unsupported['dates'] ?? 0,
        'cvgs.unsupported_certifications': unsupported['certifications'] ?? 0,
        'cvgs.unsupported_schools': unsupported['schools'] ?? 0,
        'cvgs.bullets_trimmed': trimmed,
        'cvgs.skills_dropped': dropped,
        'cvgs.lead_bullet_relevance': signals.lead_bullet_relevance,
        'cvgs.must_have_keyword_coverage': signals.must_have_keyword_coverage,
        'cvgs.jargon_phrases': signals.jargon_phrases,
        'cvgs.first_person': signals.first_person,
        'cvgs.summary_words': signals.summary_words,
      });
      return { result, usage: { node: 'writer', ...usage } };
    });
  };
}
