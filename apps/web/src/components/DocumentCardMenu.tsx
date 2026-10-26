import { useState } from 'react';
import type { RunSummary } from '@resumegraph/core';
import { createResumeClient, type ResumeClient } from '../api.js';
import { useInterviewLink } from '../features/tailor/InterviewLauncher.js';
import {
  useLinksFor,
  useTrackRun,
} from '../features/applications/documentLinks.js';
import { useCanShare } from '../features/sharing/sharing.js';
import { ItemMenu, ItemMenuItem } from './ItemMenu.js';
import { RenameDialog } from './RenameDialog.js';
import { m } from '../i18n/index.js';
import {
  IconBriefcase,
  IconFileText,
  IconLayoutKanban,
  IconMessages,
  IconPencil,
  IconShare,
  IconTag,
} from '@tabler/icons-react';

export interface DocumentCardMenuProps {
  run: RunSummary;
  /**
   * What this document is called, as the card worked it out.
   *
   * Passed in rather than derived again here: `documentTitle` needs a date
   * formatter, and a menu that built its own would be a second place deciding
   * what a document is called — which is the defect this change exists to fix,
   * reintroduced one component down.
   */
  title: string;
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: Pick<ResumeClient, 'deleteRun' | 'renameRun' | 'archiveRun'>;
  /**
   * Told when this document was renamed, so the library can retitle the card
   * without re-listing. `null` means the name was cleared and the document is
   * back to its derived title.
   */
  onRenamed?: (runId: string, name: string | null) => void;
  /**
   * Told when this document is gone, so the list that owns it can drop the
   * card. The menu deletes; it does not decide what the screen shows
   * afterwards, and a card that removed itself would leave the library's own
   * count describing a document that is not there.
   */
  onDeleted?: (runId: string) => void;
  /** Told when it was archived or restored — `null` once restored. */
  onArchived?: (runId: string, archivedAt: string | null) => void;
}

/**
 * The overflow menu on a library card.
 *
 * The card itself is one big link to the resume's review, which is the right
 * primary action and the only one it can express. This is where the others go —
 * starting with the editor, which the list otherwise has no route to at all: a
 * candidate wanting to change a design had to open the resume and then press
 * Edit on the screen inside it.
 *
 * The shared parts — trigger, Archive, Delete — are `ItemMenu`'s.
 */
export function DocumentCardMenu({
  run,
  title,
  client,
  onDeleted,
  onRenamed,
  onArchived,
}: DocumentCardMenuProps) {
  /* Its own flag: renaming and deleting can each be open at their own moment. */
  const [renaming, setRenaming] = useState(false);
  const resumes = client ?? createResumeClient();
  const interviewLink = useInterviewLink();
  const [application] = useLinksFor('resume', run.run_id);
  const trackRun = useTrackRun();
  const canShare = useCanShare();

  const pending = run.status === 'awaiting_answers';
  /*
   * A document started from a blank page was never written for a posting, so
   * there is nothing to open. ABSENT rather than disabled — unlike the editor
   * below, this is not a gap that closes later, and an item captioned "never"
   * is worse than no item.
   *
   * `origin` rather than the presence of a role: the server derives `origin`
   * from whether the run holds a posting at all, which is the same condition
   * the posting endpoint answers 404 on.
   */
  const tailored = run.origin !== 'scratch';
  /*
   * A resume that never finished has no document to edit. Listed and disabled
   * rather than hidden, with the reason — naming a gap is cheaper than having
   * it discovered.
   */
  const editable = run.status === 'done';

  return (
    <>
      <ItemMenu
        title={title}
        label={m.menu_resume_actions()}
        archived={Boolean(run.archived_at)}
        onArchive={async (archived) => {
          onArchived?.(
            run.run_id,
            await resumes.archiveRun(run.run_id, archived),
          );
        }}
        /*
         * Offered for EVERY run, not only a finished one: a run that failed or
         * was abandoned mid-interview is exactly the kind a candidate wants rid
         * of.
         */
        onDelete={async () => {
          await resumes.deleteRun(run.run_id);
          onDeleted?.(run.run_id);
        }}
        deleteNotice={
          <>
            <p>{m.menu_delete_resume_1()}</p>
            <p>{m.menu_delete_resume_2()}</p>
          </>
        }
      >
        {() => (
          <>
            <ItemMenuItem
              icon={pending ? IconMessages : IconFileText}
              to={
                pending
                  ? `/resumes/${run.run_id}/interview`
                  : `/resumes/${run.run_id}`
              }
              onSelect={(e) => {
                if (pending) interviewLink(run.run_id).onClick(e);
              }}
            >
              {pending ? m.menu_continue_interview() : m.menu_open()}
            </ItemMenuItem>
            {/* The preview with the posting open: that view is addressable. */}
            {tailored && (
              <ItemMenuItem
                icon={IconBriefcase}
                to={`/resumes/${run.run_id}?job`}
              >
                {m.menu_job_posting()}
              </ItemMenuItem>
            )}
            <ItemMenuItem
              icon={IconPencil}
              to={editable ? `/resumes/${run.run_id}/editor` : undefined}
              disabled={!editable}
              hint={
                editable
                  ? undefined
                  : pending
                    ? m.menu_after_interview()
                    : m.menu_no_document()
              }
            >
              {m.common_edit()}
            </ItemMenuItem>
            {/* The preview with the share card open, like `?job` above. */}
            {canShare && editable && (
              <ItemMenuItem
                icon={IconShare}
                to={`/resumes/${run.run_id}?share`}
              >
                {m.menu_share()}
              </ItemMenuItem>
            )}
            {/* A finished tailored resume is a job applied to, or about to be. */}
            {application ? (
              <ItemMenuItem
                icon={IconLayoutKanban}
                to={`/applications/${encodeURIComponent(application.application_id)}`}
              >
                {m.track_open_application()}
              </ItemMenuItem>
            ) : (
              trackRun &&
              tailored &&
              editable && (
                <ItemMenuItem
                  icon={IconLayoutKanban}
                  onSelect={() => void trackRun(run.run_id)}
                >
                  {m.track_this_application()}
                </ItemMenuItem>
              )
            )}
            {/* Two applications to the same role need telling apart. */}
            <ItemMenuItem icon={IconTag} onSelect={() => setRenaming(true)}>
              {m.menu_rename()}
            </ItemMenuItem>
          </>
        )}
      </ItemMenu>

      {/* Mounted only while open, so the field is seeded from the name as it
          stands each time. */}
      {renaming && (
        <RenameDialog
          open
          runId={run.run_id}
          title={title}
          name={run.name}
          client={client}
          onClose={() => setRenaming(false)}
          onRenamed={onRenamed}
        />
      )}
    </>
  );
}
