import { useState } from 'react';
import type { ResumeIntakeRequest } from '@cvgs/core';
import { Button, Dropzone, Textarea } from '../ui/index.js';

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
    <section className="stack" aria-label="Resume and job intake">
      <div>
        <p className="panel-heading">Your resume</p>
        <Dropzone
          label="Upload resume"
          accept=".pdf,.txt,text/plain,application/pdf"
          hasFile={file !== null}
          onFile={setFile}
        >
          {file ? (
            <strong>{file.name}</strong>
          ) : (
            <span>Drop a PDF or .txt here, or click to browse</span>
          )}
        </Dropzone>
      </div>

      <p className="or">or paste it</p>
      <Textarea
        aria-label="Paste resume"
        rows={8}
        value={resumeText}
        disabled={file !== null}
        onChange={(e) => setResumeText(e.target.value)}
        placeholder="Paste your current resume…"
      />

      <div>
        <p className="panel-heading">Target job</p>
        <Textarea
          aria-label="Job description"
          rows={8}
          value={jobText}
          onChange={(e) => setJobText(e.target.value)}
          placeholder="Paste the job description…"
        />
      </div>

      <Button disabled={!canContinue} onClick={() => void submit()}>
        Continue
      </Button>
    </section>
  );
}
