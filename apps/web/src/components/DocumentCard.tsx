import { Link } from 'react-router-dom';
import type { RunSummary } from '@cvgs/core';
import { Badge, Card, Icon } from '../ui/index.js';

const STATUS_TONE = {
  done: 'success',
  failed: 'danger',
  analyzing: 'neutral',
  awaiting_answers: 'warning',
  writing: 'accent',
} as const;

const STATUS_LABEL: Record<RunSummary['status'], string> = {
  done: 'Ready',
  failed: 'Failed',
  analyzing: 'Analyzing',
  awaiting_answers: 'Interview pending',
  writing: 'Writing',
};

export interface DocumentCardProps {
  run: RunSummary;
}

/**
 * One saved tailored resume, in the reference's card frame.
 *
 * The design fills the top of the card with a rasterized document thumbnail.
 * Rendering one needs the render service (`template-gallery-export`, #21), so
 * the block is a typographic stand-in with the same proportions — the frame,
 * the score badge, and the action row are the design's. It carries only
 * `RunSummary` fields, never resume text.
 */
export function DocumentCard({ run }: DocumentCardProps) {
  return (
    <Card interactive className="doc-card">
      <div className="doc-card__preview" aria-hidden="true">
        <span className="doc-card__preview-rule" />
        <span className="doc-card__preview-line" style={{ width: '85%' }} />
        <span className="doc-card__preview-line" style={{ width: '70%' }} />
        <span className="doc-card__preview-line" style={{ width: '90%' }} />
        <span className="doc-card__preview-line" style={{ width: '55%' }} />
        {/*
          The TAILORED resume's match once the run has produced one, the
          original's while it has not (#27). The card has room for one number,
          so the label says which it is — a finished resume and an in-flight one
          must not read as the same measurement.
        */}
        {(run.match_score_after ?? run.match_score) != null && (
          <span className="doc-card__score">
            <Badge tone="accent">
              {run.match_score_after ?? run.match_score}%{' '}
              {run.match_score_after != null ? 'tailored' : 'original'}
            </Badge>
          </span>
        )}
      </div>

      <div>
        <p className="doc-card__title">
          {run.target_role ?? 'Tailored resume'}
        </p>
        <p className="doc-card__meta">
          {new Date(run.created_at).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </p>
      </div>

      <div className="doc-card__foot">
        <Badge tone={STATUS_TONE[run.status]}>{STATUS_LABEL[run.status]}</Badge>
        {/*
          A run whose interview never finished has no document to open. Sending
          it to the saved-resume page would show an empty shell of something the
          candidate has already paid an allowance for; sending it back into the
          flow is the only action that means anything.
        */}
        {run.status === 'awaiting_answers' ? (
          <Link
            to={`/resumes/${run.run_id}/interview`}
            className="ui-btn ui-btn--primary ui-btn--sm"
            style={{ marginLeft: 'auto' }}
          >
            <Icon name="forum" size={16} />
            Continue
          </Link>
        ) : (
          <Link
            to={`/resumes/${run.run_id}`}
            className="ui-btn ui-btn--secondary ui-btn--sm"
            style={{ marginLeft: 'auto' }}
          >
            <Icon name="description" size={16} />
            Open
          </Link>
        )}
      </div>
    </Card>
  );
}
