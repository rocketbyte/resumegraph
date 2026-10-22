import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { CoverLetterSummary, RunSummary } from '@resumegraph/core';
import { TailorToJobDialog } from './TailorToJobDialog.js';
import { useInterviewLink } from '../features/tailor/InterviewLauncher.js';
import { m } from '../i18n/index.js';
import {
  IconArrowRight,
  IconMail,
  IconSparkles,
  IconTarget,
} from '@tabler/icons-react';
import { QUICK_ACTION } from '@/features/library/libraryStyles';

export interface DocumentQuickActionProps {
  run: RunSummary;
  title: string;
  coverLetter?: CoverLetterSummary;
}

/**
 * The one action a finished document offers beside its menu, shared by the
 * library's card and its row so the two views cannot disagree about it.
 *
 * A resume tailored to a job offers its cover letter — to write, or to view
 * once written. One started from a blank page was never written for a job, so
 * it offers tailoring instead. Anything unfinished offers neither.
 */
export function DocumentQuickAction({
  run,
  title,
  coverLetter,
}: DocumentQuickActionProps) {
  const [tailoring, setTailoring] = useState(false);
  const interviewLink = useInterviewLink();
  const finished = run.status === 'done';

  /* The one action a failed run has: resume it from the step that failed. */
  if (run.status === 'failed') {
    const link = interviewLink(run.run_id);
    return (
      <Link
        to={link.to}
        onClick={link.onClick}
        data-slot="quick-action"
        className={QUICK_ACTION}
        aria-label={m.card_retry_for({ title })}
      >
        <IconArrowRight size={16} />
        {m.common_try_again()}
      </Link>
    );
  }
  const fromScratch = run.origin === 'scratch';

  if (finished && !fromScratch) {
    return (
      <Link
        to={
          coverLetter
            ? `/cover-letters?letter=${coverLetter.id}`
            : `/cover-letters?run=${run.run_id}`
        }
        data-slot="quick-action"
        className={QUICK_ACTION}
        aria-label={
          coverLetter
            ? m.quick_view_letter_for({ title })
            : m.quick_write_letter_for({ title })
        }
        title={coverLetter ? m.quick_view_letter() : m.quick_write_letter()}
      >
        {coverLetter ? <IconMail size={16} /> : <IconSparkles size={16} />}
        {coverLetter ? m.quick_cover_letter() : m.quick_write_letter_short()}
      </Link>
    );
  }

  if (finished && fromScratch) {
    return (
      <>
        <button
          type="button"
          data-slot="quick-action"
          className={QUICK_ACTION}
          aria-label={m.quick_tailor_for({ title })}
          title={m.quick_tailor_title()}
          onClick={() => setTailoring(true)}
        >
          <IconTarget size={16} />
          {m.quick_tailor_short()}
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
