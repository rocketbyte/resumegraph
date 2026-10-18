import {
  resumeToText,
  type ResumeEdits,
  type ResumePresentation,
  type TailoredResume,
} from '@resumegraph/core';

/**
 * The editor's download plumbing. The serialization itself lives in `@resumegraph/core`
 * (`resumeToText` / `resumeObjectToText`) because the server needs the same
 * function to ground a run on the career record — see `career-profile-core`
 * (#39). What stays here is the part that is about *this screen*: which resume
 * the editor is currently showing, and what to call the file.
 */

/**
 * The plain text for a run as the editor currently presents it.
 *
 * Pure, and separate from the download plumbing on purpose: the thing worth
 * guarding is that the file says what the document on screen says — the writer's
 * output with the candidate's edits applied — not that a Blob and an anchor were
 * created correctly.
 */
export function presentedResumeText(
  run: { result?: TailoredResume; presentation?: ResumePresentation },
  edits: ResumeEdits,
  templateId: string,
): string | null {
  if (!run.result) return null;
  return resumeToText(run.result, {
    template_id: (run.presentation?.template_id ??
      templateId) as ResumePresentation['template_id'],
    edits,
    updated_at: '',
  });
}

/** A filename a candidate will recognise in their downloads folder. */
export function resumeFileName(resume: TailoredResume, ext: string): string {
  const slug = resume.resume_object.name
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase();
  return `${slug || 'resume'}-resume.${ext}`;
}
