import { Link } from 'react-router-dom';
import {
  DEFAULT_TEMPLATE_ID,
  type CoverLetterSummary,
  type RunSummary,
} from '@cvgs/core';
import type { ResumeClient } from '../api.js';
import { Badge, Card, Icon } from '../ui/index.js';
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
  /** Told when this document was deleted, so the library can drop the card. */
  onDeleted?: (runId: string) => void;
  /** Injectable for tests; the menu falls back to the real client without it. */
  client?: Pick<ResumeClient, 'deleteRun'>;
  /**
   * The cover letter already written for this job, if there is one.
   *
   * Supplied by the screen rather than fetched here: one listing answers it for
   * every card, where a card asking on its own behalf would be one request per
   * résumé for a fact the list already has. `undefined` means none — and also
   * means a listing that failed, which is the same offer either way: write one.
   */
  coverLetter?: CoverLetterSummary;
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
export function DocumentCard({
  run,
  coverLetter,
  onDeleted,
  client,
}: DocumentCardProps) {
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
  /*
   * A document started FROM SCRATCH has no posting, so no target role to be
   * named after — and "Tailored resume" is the one name for it that is false.
   *
   * Read from `origin` rather than from the missing role. The two agree today,
   * but a tailored run whose posting had no title would take the same branch
   * and be renamed on the strength of a gap in the parse.
   */
  const role =
    run.target_role ??
    (run.origin === 'scratch' ? 'Untitled resume' : 'Tailored resume');
  /* A cover letter is grounded in a finished résumé and the answers behind it,
     so a run still in the pipeline has nothing to write one from. */
  const writable = run.status === 'done';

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

      {/* Status on the left, the card's actions on the right. */}
      <div className="doc-card__foot">
        <Badge tone={STATUS_TONE[run.status]}>{STATUS_LABEL[run.status]}</Badge>

        {/*
         * The cover letter for THIS job — the one other document a candidate
         * makes for a posting, and until now reachable only from a screen that
         * asked them to find the résumé again in a select.
         *
         * One control with two states rather than two controls: a job has at
         * most one letter, so writing and viewing are the same slot answering
         * whether it exists.
         *
         * A WORD, not a glyph alone. Icon-only was tried and does not survive
         * this particular action: an envelope reads as email, a sparkle as "the
         * model did something", and the honest picture — a document — is what
         * this card's menu already uses to mean the RÉSUMÉ. At 18px, beside a
         * résumé, nothing draws "cover letter". The icon still carries the
         * STATE, since only the two labels differ; `sparkle` is this product's
         * mark for something the model writes, used on the interview and intake
         * panels already, and `mail` is the letter itself — "it is there"
         * rather than "make one".
         *
         * In the footer row beside the menu, not a full-width button under it.
         * A row of its own gave the two cards that had one a different height
         * from the card that did not, so a grid of documents stopped lining up
         * on the strength of whether a letter existed. The `title` stays for the
         * pointer and `aria-label` for the full sentence a screen reader needs —
         * "Write letter" does not say which job, and a page of these would
         * otherwise announce the same three words over and over.
         *
         * Never GENERATES from here: that is a billable call, and a card in a
         * grid has nowhere to put progress or a failure. This carries the job to
         * the screen that has both.
         *
         * Offered only for a finished résumé, because a letter is grounded in
         * one and there is nothing yet to ground it in. Raised above the card's
         * stretched link, the way the menu is: a link inside another link's hit
         * area is a link a browser decides between.
         */}
        {writable && (
          <Link
            to={
              coverLetter
                ? `/cover-letters?letter=${coverLetter.id}`
                : `/cover-letters?run=${run.run_id}`
            }
            className="doc-card__cover"
            aria-label={
              coverLetter
                ? `View the cover letter for ${role}`
                : `Write a cover letter for ${role}`
            }
            title={coverLetter ? 'View cover letter' : 'Write cover letter'}
          >
            <Icon name={coverLetter ? 'mail' : 'sparkle'} size={16} />
            {coverLetter ? 'Cover letter' : 'Write letter'}
          </Link>
        )}

        <DocumentCardMenu run={run} onDeleted={onDeleted} client={client} />
      </div>
    </Card>
  );
}
