import { useState } from 'react';
import {
  resumeObjectToText,
  type CareerProfile,
  type ResumeIntakeRequest,
  type ResumeObject,
} from '@cvgs/core';
import { Button, Dropzone, GlassPanel, Icon, Textarea } from '../ui/index.js';
import { ResumeBuilder } from './ResumeBuilder.js';

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

export interface IntakePanelProps {
  disabled?: boolean;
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
  record,
  onContinue,
}: IntakePanelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [jobText, setJobText] = useState('');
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

  // Exactly one resume feeds a run, so the two inputs clear each other.
  function chooseFile(f: File) {
    setFile(f);
    setBuilt(null);
  }
  function chooseBuilt(resume: ResumeObject) {
    setBuilt(resume);
    setFile(null);
    setBuilding(false);
  }

  const hasResume = usingRecord || file !== null || built !== null;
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
  }

  return (
    <section className="intake" aria-label="Resume and job intake">
      <div className="intake__cols">
        <GlassPanel className="intake__col intake__col--source">
          {/*
            With a record, that IS the resume. The document intake is not hidden
            to save space — it is hidden because offering it as an equal choice
            asks the candidate to decide something the product already knows the
            answer to, every single time.
          */}
          {record && (
            <>
              {/*
                Dimmed rather than removed once the box is ticked. Taking the
                sentence away would leave the candidate to infer what the tick
                did; leaving it there, quietened, shows them what they turned
                off — which is the same reason a disabled control stays on
                screen instead of vanishing.
              */}
              <p
                className="intake__from"
                data-inactive={overriding || undefined}
              >
                We’ll use <strong>your career profile</strong> — everything you
                have told us so far.
              </p>

              <hr className="intake__rule" />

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
                      setBuilt(null);
                      setBuilding(false);
                    }
                  }}
                />
                <span>Upload a different resume instead</span>
              </label>
            </>
          )}

          {/* No record: there is one way in, so it is stated rather than chosen. */}
          {!record && !building && (
            <p className="intake__from">
              Upload the resume you want <strong>tailored to this job</strong>.
            </p>
          )}

          {/*
            Kept MOUNTED and collapsed rather than removed, so the panel grows
            and shrinks instead of snapping — a height cannot transition from
            nothing.

            Collapsed it is `inert`: not focusable, not announced, not
            clickable. Hiding something by size alone would leave it in the tab
            order and the accessibility tree, which is worse than showing it.
          */}
          <div
            className="intake__reveal"
            data-open={!usingRecord || undefined}
            inert={usingRecord}
          >
            <div className="intake__reveal-inner">
              {building ? (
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
              )}
            </div>
          </div>
        </GlassPanel>

        {/*
          The two halves meet here. Arrows point INWARD from each side because
          nothing is being sent one way — the resume and the posting are read
          together to produce one document, and a single arrow would suggest a
          direction that does not exist.
        */}
        <div className="intake__combine">
          <span className="intake__combine-mark" aria-hidden="true">
            <Icon name="arrow_forward" size={14} />
            <Icon name="arrow_back" size={14} />
          </span>
          <span className="ui-visually-hidden">
            Your resume and the target job are read together to produce one
            tailored resume.
          </span>
        </div>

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
