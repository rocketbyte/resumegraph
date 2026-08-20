import type { ResumeEdits, RunView } from '@cvgs/core';
import { presentedResumeText, resumeFileName } from '../tailor/resumeText.js';

/**
 * Hands the presented résumé to the browser as a .txt download.
 *
 * Shared rather than owned by the editor: the preview offers the same export,
 * and two copies of "flatten it, name the file, click a link" would be two
 * places for the file name to drift from `resumeFileName`.
 */
export function downloadResumeText(
  run: RunView,
  edits: ResumeEdits,
  templateId: string,
) {
  const text = presentedResumeText(run, edits, templateId);
  if (!text || !run.result) return;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = resumeFileName(run.result, 'txt');
  link.click();
  URL.revokeObjectURL(url);
}
