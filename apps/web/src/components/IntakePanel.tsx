import { useState } from 'react';
import type { ResumeIntakeRequest } from '@cvgs/core';
import { Button, Dropzone, GlassPanel, Icon, Textarea } from '../ui/index.js';

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

export interface IntakePanelProps {
  disabled?: boolean;
  onContinue(resume: ResumeIntakeRequest, jobText: string): void;
}

/** Left panel: upload/paste the CV + the job details, then Continue. */
export function IntakePanel({ disabled, onContinue }: IntakePanelProps) {
  const [resumeText, setResumeText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [jobText, setJobText] = useState('');

  const hasResume = file !== null || resumeText.trim().length > 0;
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
      resume = { resume_text: resumeText };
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
            onFile={setFile}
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

          <p className="intake__or">
            <span>or paste it</span>
          </p>
          <Textarea
            aria-label="Paste resume"
            rows={8}
            value={resumeText}
            disabled={file !== null}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste your current resume…"
          />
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
