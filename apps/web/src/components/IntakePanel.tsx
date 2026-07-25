import { useEffect, useState } from 'react';
import {
  DEFAULT_SOURCE_RESUME_LIST,
  type ResumeIntakeRequest,
  type SourceResume,
} from '@cvgs/core';
import { createResumeClient } from '../api.js';
import { Button, Dropzone, GlassPanel, Icon, Textarea } from '../ui/index.js';

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

/**
 * Module scope so the effect below has a stable dependency. `async` so a client
 * that throws synchronously (no session, no fetch) rejects into the effect's
 * catch instead of escaping it.
 */
const defaultListSources = async (limit: number) =>
  createResumeClient().listSourceResumes(limit);

/** What a resume with no filename (pasted, or supplied by an older client) is called. */
const UNNAMED_SOURCE = 'Previous resume';

export interface IntakePanelProps {
  disabled?: boolean;
  /** Injectable for tests; the candidate's previously provided resumes. */
  listSources?: (limit: number) => Promise<SourceResume[]>;
  onContinue(resume: ResumeIntakeRequest, jobText: string): void;
}

/** Left panel: upload or reuse the CV + the job details, then Continue. */
export function IntakePanel({
  disabled,
  listSources = defaultListSources,
  onContinue,
}: IntakePanelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [sources, setSources] = useState<SourceResume[]>([]);
  const [sourceId, setSourceId] = useState<string | null>(null);
  const [jobText, setJobText] = useState('');

  useEffect(() => {
    let alive = true;
    listSources(DEFAULT_SOURCE_RESUME_LIST)
      .then((s) => alive && setSources(s.slice(0, DEFAULT_SOURCE_RESUME_LIST)))
      // Silent: a picker that cannot load is a missing convenience, not a
      // reason to block intake — uploading still works.
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [listSources]);

  // Exactly one resume feeds a run, so the two inputs clear each other.
  function chooseFile(f: File) {
    setFile(f);
    setSourceId(null);
  }
  function chooseSource(id: string) {
    setSourceId(id);
    setFile(null);
  }

  const hasResume = file !== null || sourceId !== null;
  const canContinue = hasResume && jobText.trim().length > 0 && !disabled;

  async function submit() {
    let resume: ResumeIntakeRequest;
    if (file) {
      resume = {
        content_type:
          file.type === 'application/pdf' ? 'application/pdf' : 'text/plain',
        filename: file.name,
        data: await fileToBase64(file),
      };
    } else {
      // Reuse: the server already holds this document — sending the id keeps
      // it a single stored copy.
      resume = { resume_id: sourceId as string };
    }
    onContinue(resume, jobText);
  }

  return (
    <section className="intake" aria-label="Resume and job intake">
      <div className="intake__cols">
        <GlassPanel className="intake__col">
          <h2 className="intake__title">Your resume</h2>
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
                <span className="intake__hint">PDF or .txt, up to 10MB</span>
              </>
            )}
          </Dropzone>

          {sources.length > 0 && (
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
                  Select a previous resume
                </legend>
                {sources.map((s) => (
                  <label
                    key={s.id}
                    className={
                      s.id === sourceId
                        ? 'intake__source intake__source--selected'
                        : 'intake__source'
                    }
                  >
                    <input
                      type="radio"
                      name="source-resume"
                      className="ui-visually-hidden"
                      checked={s.id === sourceId}
                      onChange={() => chooseSource(s.id)}
                    />
                    <Icon
                      name={s.id === sourceId ? 'check' : 'description'}
                      size={16}
                    />
                    <span className="intake__source-name">
                      {s.filename ?? UNNAMED_SOURCE}
                    </span>
                  </label>
                ))}
              </fieldset>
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
