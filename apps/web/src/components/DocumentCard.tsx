import { Link } from 'react-router-dom';
import { DEFAULT_TEMPLATE_ID, type RunSummary } from '@cvgs/core';
import { Badge, Card } from '../ui/index.js';
import { TEMPLATE_THUMBS } from '../features/template/thumbnails.js';
import { DocumentCardMenu } from './DocumentCardMenu.js';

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
 * The card shows the MINIATURE OF ITS TEMPLATE — the same drawing the template
 * chooser shows, so a card and the chooser cannot disagree about what a
 * template looks like, and a candidate with several resumes can tell them apart
 * by sight rather than by reading every title.
 *
 * It is a drawing of the template's SHAPE, never a rendering of the candidate's
 * document. That is the whole reason it can be here: it is built from
 * `template_id` alone, so a listing still carries only `RunSummary` fields and
 * never resume text. The block it replaced was four grey bars standing in for a
 * rasterized thumbnail that needed a render service (#21) — identical on every
 * card, which made the list useless for the one thing a list is for.
 *
 * `TEMPLATE_THUMBS` and nothing else is imported from the template feature.
 * `registry.ts` carries the Craft.js documents and their resolvers, so reaching
 * for it to draw a small picture would pull the whole editing machinery into
 * the library screen — the coupling `thumbnails.ts` exists to avoid.
 */
export function DocumentCard({ run }: DocumentCardProps) {
  /*
   * The default, not a blank frame, for a resume nobody has designed. Such a
   * resume is not undesigned — it renders and exports through the catalog's
   * default whenever anyone opens it, so the default's miniature is what the
   * document would actually print as. An empty card would be describing
   * something that does not exist, and would read as "this one is broken".
   *
   * This is also the branch a newer client takes against a server that does not
   * send the field yet, so version skew shares a path that is exercised rather
   * than getting an untested one of its own.
   */
  const Thumb = TEMPLATE_THUMBS[run.template_id ?? DEFAULT_TEMPLATE_ID];

  /*
   * Where the whole card goes.
   *
   * A run whose interview never finished has no document to open. Sending it to
   * the saved-resume page would show an empty shell of something the candidate
   * has already paid an allowance for; sending it back into the flow is the only
   * destination that means anything. That routing predates the card being one
   * link and is unchanged by it — what moved is where you press, not where you
   * land.
   */
  const pending = run.status === 'awaiting_answers';
  const to = pending
    ? `/resumes/${run.run_id}/interview`
    : `/resumes/${run.run_id}`;
  const role = run.target_role ?? 'Tailored resume';

  return (
    <Card interactive className="doc-card">
      <div className="doc-card__preview">
        <Thumb />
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
          {/*
           * The link is the TITLE, and it stretches over the whole card with a
           * pseudo-element (`.doc-card__open::after`) so pressing anywhere opens
           * the résumé.
           *
           * It used to be an `<a>` wrapped around the card, which was simpler
           * and became wrong the moment the card grew a menu button: `<a>` may
           * not contain interactive content, and a browser resolving that
           * invalid nesting generally decides you followed the link. The
           * stretch keeps the whole card as the target while leaving the button
           * a legitimate sibling.
           *
           * `aria-label` rather than the card's own text: unlabelled, this
           * announces as "91% tailored Staff SRE Jul 20 2026 Ready" — every
           * fact on the card and no indication of what pressing it does.
           */}
          <Link
            to={to}
            className="doc-card__open"
            aria-label={
              pending ? `Continue the interview for ${role}` : `Open ${role}`
            }
          >
            {role}
          </Link>
        </p>
        <p className="doc-card__meta">
          {new Date(run.created_at).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </p>
      </div>

      {/* Status on the left, the overflow menu on the right. The action buttons
          that used to live here went when the card itself became the action. */}
      <div className="doc-card__foot">
        <Badge tone={STATUS_TONE[run.status]}>{STATUS_LABEL[run.status]}</Badge>
        <DocumentCardMenu run={run} />
      </div>
    </Card>
  );
}
