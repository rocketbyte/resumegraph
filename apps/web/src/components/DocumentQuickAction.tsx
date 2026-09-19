import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { CoverLetterSummary, RunSummary } from '@cvgs/core';
import { Icon } from '../ui/index.js';
import { TailorToJobDialog } from './TailorToJobDialog.js';

export interface DocumentQuickActionProps {
  run: RunSummary;
  title: string;
  coverLetter?: CoverLetterSummary;
}

/**
 * The one action a finished document offers beside its menu, shared by the
 * library's card and its row so the two views cannot disagree about it.
 *
 * A résumé tailored to a job offers its cover letter — to write, or to view
 * once written. One started from a blank page was never written for a job, so
 * it offers tailoring instead. Anything unfinished offers neither.
 */
export function DocumentQuickAction({
  run,
  title,
  coverLetter,
}: DocumentQuickActionProps) {
  const [tailoring, setTailoring] = useState(false);
  const finished = run.status === 'done';
  const fromScratch = run.origin === 'scratch';

  if (finished && !fromScratch) {
    return (
      <Link
        to={
          coverLetter
            ? `/cover-letters?letter=${coverLetter.id}`
            : `/cover-letters?run=${run.run_id}`
        }
        className="doc-card__cover"
        aria-label={
          coverLetter
            ? `View the cover letter for ${title}`
            : `Write a cover letter for ${title}`
        }
        title={coverLetter ? 'View cover letter' : 'Write cover letter'}
      >
        <Icon name={coverLetter ? 'mail' : 'sparkle'} size={16} />
        {coverLetter ? 'Cover letter' : 'Write letter'}
      </Link>
    );
  }

  if (finished && fromScratch) {
    return (
      <>
        <button
          type="button"
          className="doc-card__cover"
          aria-label={`Tailor ${title} to a job`}
          title="Tailor to a job"
          onClick={() => setTailoring(true)}
        >
          <Icon name="target" size={16} />
          Tailor to job
        </button>
        {/* Mounted only while open, so the posting box starts empty each time
            rather than holding a draft from a dialog that was dismissed. */}
        {tailoring && (
          <TailorToJobDialog
            open
            runId={run.run_id}
            title={title}
            onClose={() => setTailoring(false)}
          />
        )}
      </>
    );
  }

  return null;
}
