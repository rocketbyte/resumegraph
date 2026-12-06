import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  DEFAULT_TEMPLATE_ID,
  type CoverLetterSummary,
  type RunSummary,
} from '@resumegraph/core';
import { documentDate, titleOf } from '../documentTitle.js';
import { statusLabel, STATUS_VARIANT } from '../documentStatus.js';
import type { ResumeClient } from '../api.js';
import { TEMPLATE_THUMBS } from '../features/template/thumbnails.js';
import { useInterviewLink } from '../features/tailor/InterviewLauncher.js';
import { DocumentCardMenu } from './DocumentCardMenu.js';
import { ApplicationChip } from '../features/applications/documentLinks.js';
import { SharedChip } from '../features/sharing/sharing.js';
import { DocumentQuickAction } from './DocumentQuickAction.js';
import { m } from '../i18n/index.js';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/Card';
import {
  DOC_CARD,
  DOC_FOOT,
  DOC_META,
  DOC_OPEN,
  DOC_PREVIEW,
  DOC_SCORE,
  DOC_TITLE,
} from '@/features/library/libraryStyles';

export interface DocumentCardProps {
  run: RunSummary;
  /** Told when this document was deleted, so the library can drop the card. */
  onDeleted?: (runId: string) => void;
  /** Told when it was renamed, so the library can retitle it without re-listing. */
  onRenamed?: (runId: string, name: string | null) => void;
  /** Injectable for tests; the menu falls back to the real client without it. */
  client?: Pick<ResumeClient, 'deleteRun' | 'renameRun' | 'archiveRun'>;
  /** Injectable for tests: reads the resume the card draws. */
  reader?: Pick<ResumeClient, 'getRun'>;
  /** Told when it was archived or restored, so the library can move the card. */
  onArchived?: (runId: string, archivedAt: string | null) => void;
  /**
   * The cover letter already written for this job, if there is one.
   *
   * Supplied by the screen rather than fetched here: one listing answers it for
   * every card, where a card asking on its own behalf would be one request per
   * resume for a fact the list already has. `undefined` means none — and also
   * means a listing that failed, which is the same offer either way: write one.
   */
  coverLetter?: CoverLetterSummary;
}

/**
 * One saved document — tailored to a posting or started from a blank page — in
 * the reference's card frame.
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
/* The templates arrive with it, so the library paints its cards first. */
const ResumeThumbnail = lazy(
  () => import('../features/library/ResumeThumbnail.js'),
);

export function DocumentCard({
  run,
  coverLetter,
  onDeleted,
  onRenamed,
  onArchived,
  client,
  reader,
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
  /* A failed run goes back into the same flow, which resumes it from the step
     that failed; the saved-resume page would show a document that is not there. */
  const failed = run.status === 'failed';
  const resumable = pending || failed;
  const interviewLink = useInterviewLink();
  const to = resumable
    ? `/resumes/${run.run_id}/interview`
    : `/resumes/${run.run_id}`;
  /*
   * What this document is CALLED, and how it is DATED on its face.
   *
   * Both from the app's one helper rather than worked out here: the library's
   * search, the cover-letter picker and the editor's header ask the same
   * question, and a card that answered it alone is how a resume started from a
   * blank page came to be announced as "Tailored resume".
   */
  const date = documentDate(run.created_at);
  const title = titleOf(run);
  return (
    <Card interactive className={DOC_CARD}>
      <div data-slot="card-preview" className={DOC_PREVIEW}>
        <Thumb />
        {/* The resume itself, over the drawing, once it has loaded
            (`library-real-thumbnails`). Only a finished run has one. */}
        {run.status === 'done' && (
          <Suspense fallback={null}>
            <ResumeThumbnail
              runId={run.run_id}
              version={run.updated_at}
              client={reader}
            />
          </Suspense>
        )}
        {/*
          The TAILORED resume's match once the run has produced one, the
          original's while it has not (#27). The card has room for one number,
          so the label says which it is — a finished resume and an in-flight one
          must not read as the same measurement.
        */}
        {(run.match_score_after ?? run.match_score) != null && (
          <span className={DOC_SCORE}>
            <Badge>
              {run.match_score_after != null
                ? m.score_match({ score: run.match_score_after })
                : m.score_before({ score: run.match_score ?? 0 })}
            </Badge>
          </span>
        )}
      </div>

      <div>
        <p className={DOC_TITLE}>
          {/*
           * The link is the TITLE, and it stretches over the whole card with a
           * pseudo-element (`.doc-card__open::after`) so pressing anywhere opens
           * the resume.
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
            onClick={resumable ? interviewLink(run.run_id).onClick : undefined}
            data-slot="card-open"
            className={DOC_OPEN}
            aria-label={
              failed
                ? m.card_retry_for({ title })
                : pending
                  ? m.card_continue_for({ title })
                  : m.card_open({ title })
            }
          >
            {title}
          </Link>
        </p>
        {/* A document named after its date needs it said once. */}
        {!title.includes(date) && <p className={DOC_META}>{date}</p>}
        <ApplicationChip kind="resume" id={run.run_id} />
        <SharedChip runId={run.run_id} />
      </div>

      {/* Status on the left, the card's actions on the right. */}
      <div className={DOC_FOOT}>
        {/* "Ready" is every finished card's state; only a state that asks
            for something earns the space. */}
        {run.status !== 'done' && (
          <Badge variant={STATUS_VARIANT[run.status]}>
            {statusLabel(run.status)}
          </Badge>
        )}

        <DocumentQuickAction
          run={run}
          title={title}
          coverLetter={coverLetter}
        />

        <DocumentCardMenu
          run={run}
          title={title}
          onDeleted={onDeleted}
          onRenamed={onRenamed}
          onArchived={onArchived}
          client={client}
        />
      </div>
    </Card>
  );
}
