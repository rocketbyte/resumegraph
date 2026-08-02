import { useEffect, useState } from 'react';
import {
  resumeObjectToText,
  resumeToText,
  type CareerProfile,
  type ResumeIntakeRequest,
  type ResumeObject,
  type RunSummary,
} from '@cvgs/core';
import { createResumeClient, type ResumeClient } from '../api.js';
import { Button, Dropzone, GlassPanel, Icon, Textarea } from '../ui/index.js';
import { ResumeBuilder } from './ResumeBuilder.js';

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

/** How many previous resumes the picker offers. */
const MAX_SAVED = 3;

/**
 * Module scope so the effect below has a stable dependency. `async` so a client
 * that throws synchronously (no session, no fetch) rejects into the effect's
 * catch instead of escaping it.
 */
const defaultClient: Pick<ResumeClient, 'listRuns' | 'getRun'> = {
  listRuns: async () => createResumeClient().listRuns(),
  getRun: async (runId) => createResumeClient().getRun(runId),
};

/** A saved resume with no target role still needs something to be called. */
function label(run: RunSummary): string {
  if (run.target_role) return run.target_role;
  const when = new Date(run.created_at);
  return Number.isNaN(when.getTime())
    ? 'Tailored resume'
    : `Tailored resume — ${when.toLocaleDateString()}`;
}

export interface IntakePanelProps {
  disabled?: boolean;
  /** Injectable for tests; supplies the saved tailored resumes and their content. */
  client?: Pick<ResumeClient, 'listRuns' | 'getRun'>;
  /** The career record, when the owner has one. Absent ⇒ a document is required. */
  record?: CareerProfile | null;
  /**
   * `null` means "tailor from my record" — there is no document to send, and the
   * server reads the record itself rather than the client shipping it back.
   */
  onContinue(resume: ResumeIntakeRequest | null, jobText: string): void;
}

/** Left panel: upload a CV or reuse a tailored one + the job details, then Continue. */
export function IntakePanel({
  disabled,
  client = defaultClient,
  record,
  onContinue,
}: IntakePanelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [saved, setSaved] = useState<RunSummary[]>([]);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [jobText, setJobText] = useState('');
  const [loadError, setLoadError] = useState(false);
  /** A resume typed in here rather than uploaded. */
  const [built, setBuilt] = useState<ResumeObject | null>(null);
  const [building, setBuilding] = useState(false);
  /**
   * Whether the owner has chosen to override their record for this run.
   *
   * The record is the default source when there is one: it is everything they
   * have done, it needs no file and no extraction, and asking for a document
   * they already gave us is the friction this whole phase exists to remove.
   * Overriding is one checkbox, and only then does the document intake appear.
   */
  const [overriding, setOverriding] = useState(false);
  const usingRecord = Boolean(record) && !overriding;

  useEffect(() => {
    let alive = true;
    client
      .listRuns()
      .then((runs) => {
        if (!alive) return;
        // Only finished resumes: a run still being answered or one that failed
        // has no resume to start from.
        setSaved(runs.filter((r) => r.status === 'done').slice(0, MAX_SAVED));
      })
      // Silent: a picker that cannot load is a missing convenience, not a
      // reason to block intake — uploading still works.
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [client]);

  // Exactly one resume feeds a run, so the two inputs clear each other.
  function chooseFile(f: File) {
    setFile(f);
    setSavedId(null);
    setBuilt(null);
    setLoadError(false);
  }
  function chooseSaved(id: string) {
    setSavedId(id);
    setFile(null);
    setBuilt(null);
    setLoadError(false);
  }
  function chooseBuilt(resume: ResumeObject) {
    setBuilt(resume);
    setFile(null);
    setSavedId(null);
    setBuilding(false);
    setLoadError(false);
  }

  const hasResume =
    usingRecord || file !== null || savedId !== null || built !== null;
  const canContinue = hasResume && jobText.trim().length > 0 && !disabled;

  async function submit() {
    // Nothing to send: the server reads the record it already holds.
    if (usingRecord) {
      onContinue(null, jobText);
      return;
    }

    /*
     * Typed in here: already structured, so it is serialized with the same
     * helper every other path uses and needs no extraction step.
     */
    if (built) {
      onContinue({ resume_text: resumeObjectToText(built) }, jobText);
      return;
    }

    if (file) {
      onContinue(
        {
          content_type:
            file.type === 'application/pdf' ? 'application/pdf' : 'text/plain',
          filename: file.name,
          data: await fileToBase64(file),
        },
        jobText,
      );
      return;
    }

    /*
     * Reuse: the chosen resume is a finished tailoring, so its text comes from
     * the run the owner already has. Serialized with the same helper the review
     * step's copy affordance uses, so what gets tailored is exactly what the
     * candidate saw.
     */
    try {
      const run = await client.getRun(savedId as string);
      if (!run.result) {
        setLoadError(true);
        return;
      }
      onContinue({ resume_text: resumeToText(run.result) }, jobText);
    } catch {
      setLoadError(true);
    }
  }

  return (
    <section className="intake" aria-label="Resume and job intake">
      <div className="intake__cols">
        <GlassPanel className="intake__col">
          <h2 className="intake__title">Your resume</h2>
          {/*
            With a record, that IS the resume. The document intake is not hidden
            to save space — it is hidden because offering it as an equal choice
            asks the candidate to decide something the product already knows the
            answer to, every single time.
          */}
          {record && (
            <>
              <div className="intake__record">
                <span className="intake__record-icon" aria-hidden="true">
                  <Icon name="check" size={20} />
                </span>
                <span className="intake__record-text">
                  <strong>Your global resume</strong>
                  <span className="intake__hint">
                    {record.resume.name}
                    {record.resume.experience.length > 0 &&
                      ` · ${record.resume.experience.length} ${
                        record.resume.experience.length === 1 ? 'role' : 'roles'
                      }`}
                  </span>
                </span>
              </div>

              <label className="intake__override">
                <input
                  type="checkbox"
                  checked={overriding}
                  onChange={(e) => {
                    setOverriding(e.target.checked);
                    if (!e.target.checked) {
                      // Back to the record: whatever was chosen instead is not
                      // left armed behind a collapsed section.
                      setFile(null);
                      setSavedId(null);
                      setBuilt(null);
                      setBuilding(false);
                    }
                  }}
                />
                <span>Use a different resume for this job</span>
              </label>
            </>
          )}

          {!usingRecord &&
            (building ? (
              <ResumeBuilder
                initial={built}
                onDone={chooseBuilt}
                onCancel={() => setBuilding(false)}
              />
            ) : (
              <>
                <Dropzone
                  label="Upload resume"
                  accept=".pdf,.txt,text/plain,application/pdf"
                  hasFile={file !== null}
                  onFile={chooseFile}
                >
                  <span className="intake__drop-icon" aria-hidden="true">
                    <Icon name="upload" size={26} />
                  </span>
                  {file ? (
                    <strong>{file.name}</strong>
                  ) : (
                    <>
                      <strong>Upload your resume</strong>
                      <span className="intake__hint">
                        PDF or .txt, up to 10MB
                      </span>
                    </>
                  )}
                </Dropzone>

                {/*
                The other way in, for someone with no file at all. Until this
                existed, a candidate without a CV on disk could not start —
                every route into the product assumed a document they already
                had.
              */}
                <p className="intake__or">
                  <span>or</span>
                </p>
                {built ? (
                  <div className="intake__built">
                    <Icon name="check" size={18} />
                    <span>
                      <strong>{built.name}</strong>
                      <span className="intake__hint">
                        {built.experience.length}{' '}
                        {built.experience.length === 1 ? 'role' : 'roles'} —
                        typed in here
                      </span>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setBuilding(true)}
                    >
                      Edit
                    </Button>
                  </div>
                ) : (
                  /*
                  Shaped like the dropzone above it, because the two are the
                  same kind of choice. A small button beside a large drop target
                  reads as a footnote to it, and for a candidate with no file
                  this is not the footnote — it is the way in.
                */
                  <button
                    type="button"
                    className="intake__create"
                    onClick={() => setBuilding(true)}
                  >
                    <span className="intake__create-icon" aria-hidden="true">
                      <Icon name="sparkle" size={22} />
                    </span>
                    <span className="intake__create-text">
                      <strong>Create a new one</strong>
                      <span className="intake__hint">
                        No CV to hand? Type in your roles — it takes a minute
                      </span>
                    </span>
                    <Icon
                      name="arrow_forward"
                      size={18}
                      className="intake__create-go"
                    />
                  </button>
                )}
              </>
            ))}

          {!usingRecord && saved.length > 0 && (
            <>
              <p className="intake__or">
                <span>or select existing</span>
              </p>
              {/*
                Native radios: one tab stop, arrow keys move within the group,
                and the selected entry is announced as selected rather than
                signalled by color alone.
              */}
              <fieldset className="intake__sources" role="radiogroup">
                <legend className="ui-visually-hidden">
                  Select one of your tailored resumes
                </legend>
                {saved.map((run) => (
                  <label
                    key={run.run_id}
                    className={
                      run.run_id === savedId
                        ? 'intake__source intake__source--selected'
                        : 'intake__source'
                    }
                  >
                    <input
                      type="radio"
                      name="saved-resume"
                      className="ui-visually-hidden"
                      checked={run.run_id === savedId}
                      onChange={() => chooseSaved(run.run_id)}
                    />
                    <Icon
                      name={run.run_id === savedId ? 'check' : 'description'}
                      size={16}
                    />
                    <span className="intake__source-name">{label(run)}</span>
                  </label>
                ))}
              </fieldset>
              {loadError && (
                <p className="intake__hint" role="alert">
                  That resume could not be opened. Try another, or upload a
                  file.
                </p>
              )}
            </>
          )}
        </GlassPanel>

        <GlassPanel className="intake__col">
          <h2 className="intake__title">Target job</h2>
          <Textarea
            aria-label="Job description"
            rows={16}
            value={jobText}
            onChange={(e) => setJobText(e.target.value)}
            placeholder="Paste the job description…"
          />
          <p className="intake__hint">
            The full posting works best — requirements are extracted from it.
          </p>
        </GlassPanel>
      </div>

      <div className="intake__actions">
        <Button size="lg" disabled={!canContinue} onClick={() => void submit()}>
          Continue to interview
          <Icon name="arrow_forward" size={18} />
        </Button>
      </div>
    </section>
  );
}
