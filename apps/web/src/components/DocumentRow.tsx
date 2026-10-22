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
import { DocumentQuickAction } from './DocumentQuickAction.js';
import { m } from '../i18n/index.js';
import { Badge } from '@/components/ui/badge';
import {
  ROW,
  ROW_ACTIONS,
  ROW_DATE,
  ROW_MAIN,
  ROW_OPEN,
  ROW_SCORE,
  ROW_STATUS,
  ROW_SUB,
  ROW_THUMB,
} from '@/features/library/libraryStyles';

export interface DocumentRowProps {
  run: RunSummary;
  coverLetter?: CoverLetterSummary;
  onDeleted?: (runId: string) => void;
  onRenamed?: (runId: string, name: string | null) => void;
  onArchived?: (runId: string, archivedAt: string | null) => void;
  client?: Pick<ResumeClient, 'deleteRun' | 'renameRun' | 'archiveRun'>;
}

/**
 * A document as one line of the library's list view — the same facts and
 * actions as its card, at a height that lets a long library be scanned.
 *
 * Like the card, the title's link stretches over the whole row and the actions
 * are raised above it, so the row is one target and the buttons stay buttons.
 */
export function DocumentRow({
  run,
  coverLetter,
  onDeleted,
  onRenamed,
  onArchived,
  client,
}: DocumentRowProps) {
  const Thumb = TEMPLATE_THUMBS[run.template_id ?? DEFAULT_TEMPLATE_ID];
  const pending = run.status === 'awaiting_answers';
  /* Same as the card: a failed run resumes from the step that failed. */
  const failed = run.status === 'failed';
  const resumable = pending || failed;
  const interviewLink = useInterviewLink();
  const to = resumable
    ? `/resumes/${run.run_id}/interview`
    : `/resumes/${run.run_id}`;
  const title = titleOf(run);
  const date = documentDate(run.created_at);
  const score = run.match_score_after ?? run.match_score;
  /* The job it was written for, when the title does not already say so. */
  const role =
    run.target_role && run.target_role !== title ? run.target_role : null;

  return (
    <div className={ROW}>
      <span className={ROW_THUMB} data-slot="row-thumb" aria-hidden="true">
        <Thumb />
      </span>

      <div className={ROW_MAIN}>
        <Link
          to={to}
          onClick={resumable ? interviewLink(run.run_id).onClick : undefined}
          data-slot="row-open"
          className={ROW_OPEN}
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
        <span className={ROW_SUB}>
          {role ??
            (run.origin === 'scratch' ? m.row_blank() : m.row_tailored())}
        </span>
        <ApplicationChip kind="resume" id={run.run_id} />
      </div>

      <span className={ROW_SCORE}>
        {score != null && (
          <Badge>
            {run.match_score_after != null
              ? m.score_match({ score })
              : m.score_before({ score })}
          </Badge>
        )}
      </span>

      <span className={ROW_STATUS}>
        {run.status !== 'done' && (
          <Badge variant={STATUS_VARIANT[run.status]}>
            {statusLabel(run.status)}
          </Badge>
        )}
      </span>

      <span className={ROW_DATE}>{date}</span>

      <div className={ROW_ACTIONS}>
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
    </div>
  );
}
