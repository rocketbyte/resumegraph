import { useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  CareerProfileClient,
  ResumeClient,
  TemplateClient,
} from '../api.js';
import { DocumentWorkbench } from '../features/template/DocumentWorkbench.js';
import { AddSourcePanel } from '../features/profile/AddSourcePanel.js';
import { MergeReview } from '../features/profile/MergeReview.js';
import { useCareerProfile } from '../features/profile/useCareerProfile.js';
import { m, rich } from '../i18n/index.js';
import {
  IconArrowRight,
  IconDeviceFloppy,
  IconUpload,
  IconUser,
} from '@tabler/icons-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { LoadingState } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import { PAGE, PAGE_HEAD, PAGE_LEDE, PAGE_TITLE } from '@/components/page';

export interface GlobalResumeProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: CareerProfileClient;
  templateClient?: TemplateClient;
  /** Injectable for tests; supplies the finished runs that can be folded in. */
  resumeClient?: Pick<ResumeClient, 'listRuns'>;
}

const SAVE_LABEL = {
  idle: m.save_all_saved,
  dirty: m.save_changes,
  saving: m.common_saving,
  saved: m.save_all_saved,
  error: m.save_failed,
  conflict: m.save_conflict,
} as const;

/**
 * `/global-resume` — the candidate's accumulated career record.
 *
 * This is the record, not a document to send anyone. It is deliberately longer
 * than any template's ATS guarantee holds for, which is why the screen offers no
 * export and says why rather than leaving a missing control to read as a bug.
 *
 * The screen carries no standing explanation of what the record is or how long
 * it is kept. Both were removed by request; the requirements that mandated them
 * were removed with them rather than left describing a screen that no longer
 * says it. What remains about deletion is said in the confirmation dialog, at
 * the moment the choice is made.
 *
 * Nothing on this route calls a model. Creating a record from scratch is a form
 * and a write; editing it is typing. Building one from a document is
 * `profile-ingestion` (#41), which is where a model call and its allowance live.
 */
export function GlobalResume({
  client,
  templateClient,
  resumeClient,
}: GlobalResumeProps) {
  const p = useCareerProfile(client);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [adding, setAdding] = useState(false);

  if (p.load === 'loading') {
    return <LoadingState label={m.career_loading()} />;
  }

  if (p.load === 'failed') {
    return (
      <div data-slot="page" className={PAGE}>
        <Alert variant="destructive">
          {m.career_load_failed()}{' '}
          <button type="button" className="linklike" onClick={p.reload}>
            {m.common_try_again()}
          </button>
        </Alert>
      </div>
    );
  }

  /**
   * Nothing tracked yet.
   *
   * One message and one way forward, rather than a shelf of builders. The record
   * is a by-product of tailoring — the first resume you make becomes it — so the
   * honest empty state says what is (not) being tracked and points at the thing
   * that starts it, instead of asking the candidate to assemble one by hand
   * before the product has done anything for them.
   */
  if (p.load === 'absent' || !p.profile || !p.presented) {
    return (
      <div data-slot="page" className={PAGE}>
        <header className={PAGE_HEAD}>
          <div>
            <h1 className={PAGE_TITLE}>{m.nav_career_profile()}</h1>
            <p className={PAGE_LEDE}>{m.career_lede()}</p>
          </div>
        </header>
        <EmptyState
          as="h2"
          icon={IconUser}
          title={m.career_empty_title()}
          tailors
          action={
            <Link to="/resumes/new" className={buttonVariants()}>
              {m.career_empty_cta()}
              <IconArrowRight size={18} />
            </Link>
          }
          footnote={m.career_empty_footnote()}
        >
          {m.career_empty()}
        </EmptyState>
      </div>
    );
  }

  const profile = p.profile;

  return (
    <div data-slot="page" className={PAGE}>
      <h1 className="sr-only">{m.nav_career_profile()}</h1>
      <DocumentWorkbench
        actions={
          <>
            <span className="sr-only" role="status">
              {SAVE_LABEL[p.save]()}
            </span>

            <button
              type="button"
              className="inline-flex items-center justify-center gap-[3px] w-[1.875rem] h-[1.875rem] text-(--color-text-muted) bg-(--color-surface) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] cursor-pointer shadow-(--shadow-sm) [transition:background_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out),_transform_var(--dur-fast)_var(--ease-out)] p-0 hover:not-disabled:text-(--color-text) hover:not-disabled:bg-(--color-surface-2) hover:not-disabled:shadow-(--shadow-md) hover:not-disabled:[transform:translateY(-1px)] active:not-disabled:shadow-none active:not-disabled:[transform:translateY(0)] disabled:shadow-none disabled:text-(--color-text-subtle) disabled:cursor-default disabled:opacity-[0.55] motion-reduce:[transition:none] motion-reduce:hover:not-disabled:[transform:none] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] data-pending:text-(--color-on-accent) data-pending:bg-(--color-accent) data-pending:border-(--color-accent) data-[tone=error]:text-(--color-on-danger) data-[tone=error]:bg-(--color-danger-fill) data-[tone=error]:border-(--color-danger-fill)"
              aria-label={m.career_add_resume()}
              title={m.career_add_resume()}
              disabled={p.ingest !== 'idle'}
              onClick={() => setAdding((open) => !open)}
            >
              <IconUpload size={16} />
            </button>

            <button
              type="button"
              className="inline-flex items-center justify-center gap-[3px] w-[1.875rem] h-[1.875rem] text-(--color-text-muted) bg-(--color-surface) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] cursor-pointer shadow-(--shadow-sm) [transition:background_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out),_transform_var(--dur-fast)_var(--ease-out)] p-0 hover:not-disabled:text-(--color-text) hover:not-disabled:bg-(--color-surface-2) hover:not-disabled:shadow-(--shadow-md) hover:not-disabled:[transform:translateY(-1px)] active:not-disabled:shadow-none active:not-disabled:[transform:translateY(0)] disabled:shadow-none disabled:text-(--color-text-subtle) disabled:cursor-default disabled:opacity-[0.55] motion-reduce:[transition:none] motion-reduce:hover:not-disabled:[transform:none] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] data-pending:text-(--color-on-accent) data-pending:bg-(--color-accent) data-pending:border-(--color-accent) data-[tone=error]:text-(--color-on-danger) data-[tone=error]:bg-(--color-danger-fill) data-[tone=error]:border-(--color-danger-fill)"
              data-tone={
                p.save === 'error' || p.save === 'conflict'
                  ? 'error'
                  : undefined
              }
              data-pending={p.save === 'dirty' || undefined}
              aria-label={SAVE_LABEL[p.save]()}
              title={SAVE_LABEL[p.save]()}
              disabled={p.save === 'idle' || p.save === 'saved'}
              onClick={() => void p.commit()}
            >
              {p.save === 'saving' ? (
                <Spinner />
              ) : (
                <IconDeviceFloppy size={16} />
              )}
            </button>
          </>
        }
        documentKey={`career:${profile.owner_id}`}
        templateId={p.templateId}
        onChooseTemplate={p.chooseTemplate}
        templateClient={templateClient}
        base={profile.resume}
        presented={p.presented}
        onEditsChange={p.setEdits}
        style={p.style}
        onStyleChange={p.setStyle}
        formats={p.formats}
        selectedFormat={p.selectedFormat}
        onFieldChange={p.formatSelection}
        onSelectionChange={p.setSelection}
      />

      {/* Stays mounted while applying, so the candidate sees the work happening
          against the choices they just made rather than an empty screen. */}
      {p.proposal && (p.ingest === 'reviewing' || p.ingest === 'applying') && (
        <MergeReview
          proposal={p.proposal}
          busy={p.ingest === 'applying'}
          onApply={(resolutions) => void p.applyMerge(resolutions)}
          onDiscard={() => void p.discardMerge()}
        />
      )}

      {adding && !p.proposal && (
        <AddSourcePanel
          busy={p.ingest === 'adding'}
          resumeClient={resumeClient}
          onAdd={(input) => void p.addSource(input)}
          onCancel={() => setAdding(false)}
        />
      )}

      {p.ingestError === 'quota_exceeded' && (
        <Alert variant="warning">{m.career_quota()}</Alert>
      )}

      {p.ingestError === 'failed' && (
        <Alert variant="destructive">
          {m.career_add_failed()}{' '}
          <button
            type="button"
            className="linklike"
            onClick={() => void p.retryAddSource()}
          >
            {m.common_try_again()}
          </button>
        </Alert>
      )}

      {p.save === 'conflict' && (
        <Alert variant="warning">
          {rich(m.career_conflict, {
            reload: (
              <button type="button" className="linklike" onClick={p.reload}>
                {m.career_reload_latest()}
              </button>
            ),
          })}
        </Alert>
      )}

      {p.save === 'error' && (
        <Alert variant="destructive">{m.career_save_failed()}</Alert>
      )}

      {/*
        The control only. What it costs you is stated in the panel's own note
        just above it — `global-resume-surface` requires the screen to say
        plainly that the record is kept until deleted, and it still does: the
        people who read a privacy page are not the people making this choice,
        and nobody can consent to a trade they were not shown.
      */}
      <div
        data-slot="profile-retention"
        className="fixed right-(--side-panel-gutter) bottom-(--side-panel-gutter) z-25 m-0 flex w-(--side-panel-w) rounded-(--radius-2xl) bg-(--panel-glass-bg) p-[12px] shadow-[0_2px_6px_oklch(0.4_0.03_60/0.06),0_18px_40px_-20px_oklch(0.4_0.03_60/0.4),var(--ring-inset)] [backdrop-filter:var(--panel-blur)] max-[60rem]:static max-[60rem]:mt-(--space-5) max-[60rem]:w-auto print:hidden"
      >
        <Button
          variant="outline"
          size="sm"
          onClick={() => setConfirmingDelete(true)}
        >
          {m.career_delete()}
        </Button>
      </div>

      <Dialog
        open={confirmingDelete}
        onOpenChange={(next) => {
          if (!next) setConfirmingDelete(false);
        }}
      >
        <DialogContent showCloseButton={false} closeLabel={m.common_close()}>
          <DialogHeader>
            <DialogTitle>{m.career_delete_title()}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p>{m.career_delete_body_1()}</p>
            <p>
              <strong>{m.career_delete_body_2_strong()}</strong>{' '}
              {m.career_delete_body_2_rest()}
            </p>
          </DialogBody>
          <DialogFooter>
            {
              <>
                <Button
                  variant="outline"
                  onClick={() => setConfirmingDelete(false)}
                >
                  {m.menu_keep()}
                </Button>
                {/* Danger, not the accent: the accent is what every other primary
                action in the product uses for "yes, go on". */}
                <Button
                  variant="destructive"
                  onClick={() => {
                    setConfirmingDelete(false);
                    void p.remove();
                  }}
                >
                  {m.menu_delete_confirm()}
                </Button>
              </>
            }
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
