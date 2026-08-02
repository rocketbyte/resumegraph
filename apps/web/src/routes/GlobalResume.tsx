import { useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  CareerProfileClient,
  ResumeClient,
  TemplateClient,
} from '../api.js';
import {
  Alert,
  Button,
  Card,
  Dialog,
  GlassPanel,
  Icon,
  Spinner,
} from '../ui/index.js';
import { DocumentWorkbench } from '../features/template/DocumentWorkbench.js';
import { AddSourcePanel } from '../features/profile/AddSourcePanel.js';
import { MergeReview } from '../features/profile/MergeReview.js';
import { SourcesPanel } from '../features/profile/SourcesPanel.js';
import { useCareerProfile } from '../features/profile/useCareerProfile.js';
import '../features/template/designer.css';
import '../features/profile/profile.css';

export interface GlobalResumeProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: CareerProfileClient;
  templateClient?: TemplateClient;
  /** Injectable for tests; supplies the finished runs that can be folded in. */
  resumeClient?: Pick<ResumeClient, 'listRuns'>;
}

const SAVE_LABEL = {
  idle: 'All changes saved',
  dirty: 'Save changes',
  saving: 'Saving…',
  saved: 'All changes saved',
  error: 'Couldn’t save — try again',
  conflict: 'This record changed elsewhere',
} as const;

/**
 * `/global-resume` — the candidate's accumulated career record.
 *
 * This is the record, not a document to send anyone. It is deliberately longer
 * than any template's ATS guarantee holds for, which is why the screen offers no
 * export and says why rather than leaving a missing control to read as a bug.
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
    return (
      <div className="section">
        <Card>
          <p className="muted">
            <Spinner /> Loading your global resume…
          </p>
        </Card>
      </div>
    );
  }

  if (p.load === 'failed') {
    return (
      <div className="section">
        <Alert tone="danger">
          Couldn’t load your global resume.{' '}
          <button type="button" className="linklike" onClick={p.reload}>
            Try again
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
      <div className="section profile-none">
        <div className="profile-none__card">
          <span className="profile-none__icon" aria-hidden="true">
            <Icon name="description" size={40} />
          </span>
          <h1 className="profile-none__title">No global resume yet</h1>
          <p className="profile-none__note">
            Nothing about your career is being tracked yet. Your global resume
            is one record of everything you have done — it builds itself from
            the resumes you tailor, so every job after the first starts from
            everything, not from a file you have to find again.
          </p>
          <Link className="btn btn--primary" to="/resumes/new">
            Tailor a resume to a job
            <Icon name="arrow_forward" size={18} />
          </Link>
        </div>
      </div>
    );
  }

  const profile = p.profile;

  return (
    <div className="section">
      <DocumentWorkbench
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
        aside={
          <SourcesPanel
            profile={profile}
            selection={p.selection}
            selectedSources={p.selectedSources}
          />
        }
        hint={
          <>
            This is your record, not a document to send. Click any line to edit
            it. <Link to="/resumes/new">Tailor it to a job</Link> to get a
            resume you can download.
          </>
        }
        actions={
          <>
            <span className="sr-only" role="status">
              {SAVE_LABEL[p.save]}
            </span>

            <button
              type="button"
              className="fmt__action"
              aria-label="Add a resume to this record"
              title="Add a resume to this record"
              disabled={p.ingest !== 'idle'}
              onClick={() => setAdding((open) => !open)}
            >
              <Icon name="upload" size={16} />
            </button>

            <button
              type="button"
              className="fmt__action"
              data-tone={
                p.save === 'error' || p.save === 'conflict'
                  ? 'error'
                  : undefined
              }
              data-pending={p.save === 'dirty' || undefined}
              aria-label={SAVE_LABEL[p.save]}
              title={SAVE_LABEL[p.save]}
              disabled={p.save === 'idle' || p.save === 'saved'}
              onClick={() => void p.commit()}
            >
              {p.save === 'saving' ? (
                <Spinner />
              ) : (
                <Icon name="save" size={16} />
              )}
            </button>
          </>
        }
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
        <Alert tone="warning">
          You have used this month’s allowance for adding resumes to your global
          resume. This does not affect tailoring — you can still make tailored
          resumes.
        </Alert>
      )}

      {p.ingestError === 'failed' && (
        <Alert tone="danger">
          That resume couldn’t be added. Nothing on your global resume has
          changed.
        </Alert>
      )}

      {p.save === 'conflict' && (
        <Alert tone="warning">
          Your global resume changed somewhere else while you were editing.
          Nothing here has been saved and nothing there was overwritten.{' '}
          <button type="button" className="linklike" onClick={p.reload}>
            Reload the latest version
          </button>{' '}
          — your unsaved typing will be lost, so copy anything you want to keep
          first.
        </Alert>
      )}

      {p.save === 'error' && (
        <Alert tone="danger">
          Couldn’t save your global resume. Your edits are still here — try
          saving again.
        </Alert>
      )}

      {/*
        Stated where the record is, not in a settings page. The people who read a
        privacy page are not the people making this choice, and nobody can
        consent to a trade they were not shown.
      */}
      <GlassPanel className="profile-retention">
        <p>
          <Icon name="lightbulb" size={16} />
          Your global resume is kept until you delete it — unlike a tailored
          resume, which belongs to the job you made it for.
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setConfirmingDelete(true)}
        >
          Delete my global resume
        </Button>
      </GlassPanel>

      <Dialog
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        title="Delete your global resume?"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setConfirmingDelete(false)}
            >
              Keep it
            </Button>
            <Button
              onClick={() => {
                setConfirmingDelete(false);
                void p.remove();
              }}
            >
              Delete it
            </Button>
          </>
        }
      >
        <p>
          This removes the record itself — everything it knows about your
          experience, and where each part came from.
        </p>
        <p>
          <strong>Your account and your tailored resumes stay.</strong> Nothing
          in Documents is affected.
        </p>
      </Dialog>
    </div>
  );
}
