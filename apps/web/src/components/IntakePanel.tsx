import { useState } from 'react';
import type { ResumeIntakeRequest } from '@cvgs/core';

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
        content_type: file.type === 'application/pdf' ? 'application/pdf' : 'text/plain',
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
      <h2>Your resume</h2>
      <input
        type="file"
        accept=".pdf,.txt,text/plain,application/pdf"
        aria-label="Upload resume"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <p className="or">or paste it</p>
      <textarea
        aria-label="Paste resume"
        rows={10}
        value={resumeText}
        disabled={file !== null}
        onChange={(e) => setResumeText(e.target.value)}
        placeholder="Paste your current resume…"
      />

      <h2>Target job</h2>
      <textarea
        aria-label="Job description"
        rows={10}
        value={jobText}
        onChange={(e) => setJobText(e.target.value)}
        placeholder="Paste the job description…"
      />

      <button type="button" disabled={!canContinue} onClick={() => void submit()}>
        Continue
      </button>
    </section>
  );
}
