import { useMemo } from 'react';
import { KNOWLEDGE_BASE, type JobSummary, type Question } from '@cvgs/core';
import { GlassPanel, Icon } from '../ui/index.js';

export interface InterviewAsideProps {
  /** The analyzed job, when the run's response carried one. */
  job: JobSummary | null;
  /** Pre-tailoring match score from the gap report, when known. */
  matchScore: number | null;
  questions: readonly Question[];
  /** 0-based index of the live question. */
  cursor: number;
}

/**
 * The interview's supporting panels (web-stitch-redesign, #19).
 *
 * Everything here is rendered from data the run ALREADY produced — the job
 * projection, the gap report's match score and per-requirement evidence, and
 * the static knowledge base. No panel triggers a model call. The design labels
 * the score bar "real-time"; it is instead labelled as what the number actually
 * is (the match before tailoring), because a mislabelled honest number is worse
 * than a plainly labelled one.
 *
 * Deliberately untouched by `tailored-match-score` (#27), which replaced the
 * pre-tailoring score with the post-tailoring one everywhere it was wrong. It is
 * not wrong here: mid-interview there IS no tailored resume, so the before score
 * is the only one that exists — and this panel's copy ("your answers below are
 * what close the gap") is already about closing exactly that number.
 */
export function InterviewAside({
  job,
  matchScore,
  questions,
  cursor,
}: InterviewAsideProps) {
  const remaining = questions.length - cursor;
  const mustHave = useMemo(
    () => questions.filter((q) => q.priority === 'must_have').length,
    [questions],
  );

  // Two static coaching rules from the knowledge base — the same authority the
  // writer is given, so the advice on screen matches the standard it writes to.
  const tips = useMemo(
    () =>
      KNOWLEDGE_BASE.rules
        .filter((r) => r.dimension === 'impact-quantification')
        .slice(0, 2),
    [],
  );

  return (
    <aside className="interview-aside" aria-label="Interview context">
      {matchScore != null && (
        <GlassPanel className="aside-card">
          <h3 className="aside-card__title">
            <Icon name="target" size={16} />
            Match before tailoring
          </h3>
          <div
            className="aside-meter"
            role="meter"
            aria-valuenow={matchScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Match score before tailoring"
          >
            <span
              className="aside-meter__fill"
              style={{ width: `${matchScore}%` }}
            />
          </div>
          <p className="aside-card__note">
            <strong>{matchScore}%</strong> — your answers below are what close
            the rest.
          </p>
          <ul className="aside-facts">
            <li>
              <strong>{remaining}</strong>{' '}
              {remaining === 1 ? 'question' : 'questions'} left
            </li>
            <li>
              <strong>{mustHave}</strong> must-have{' '}
              {mustHave === 1 ? 'gap' : 'gaps'}
            </li>
          </ul>
        </GlassPanel>
      )}

      {job && (
        <GlassPanel accentEdge className="aside-card">
          <h3 className="aside-card__title">
            <Icon name="description" size={16} />
            Target job
          </h3>
          <p className="aside-card__role">{job.title}</p>
          {(job.company || job.seniority) && (
            <p className="aside-card__note">
              {[job.company, job.seniority].filter(Boolean).join(' • ')}
            </p>
          )}
          {job.keywords.length > 0 && (
            <>
              <p className="aside-card__label">Top skills required</p>
              <ul className="aside-tags">
                {job.keywords.map((kw) => (
                  <li key={kw}>{kw}</li>
                ))}
              </ul>
            </>
          )}
        </GlassPanel>
      )}

      <GlassPanel className="aside-card">
        <h3 className="aside-card__title">
          <Icon name="lightbulb" size={16} />
          How to answer
        </h3>
        <ul className="aside-tips">
          {tips.map((tip) => (
            <li key={tip.id}>
              <Icon name="check" size={16} />
              <span>{tip.statement}</span>
            </li>
          ))}
        </ul>
      </GlassPanel>
    </aside>
  );
}
