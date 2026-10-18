import type { ResumeEdits, RunView } from '@resumegraph/core';
import { presentedResumeText, resumeFileName } from '../tailor/resumeText.js';

/**
 * Hands the presented resume to the browser as a .txt download.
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

/**
 * Hands the server-rendered PDF to the browser as a download.
 *
 * Separate from the text export because the two fail differently: a text export
 * is arithmetic over data already in the page and cannot fail, and this one is a
 * network call to a service that can be cold, busy or down. What it must never
 * do is fail silently — see `DownloadMenu`, which reports the failure and offers
 * the browser's own print instead.
 */
export function savePdfBlob(blob: Blob, result: RunView['result']): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  /*
   * The file name must never be able to fail the download.
   *
   * `resumeFileName` reads through to `resume_object.name`, so a resume missing
   * one throws — and the caller treats a throw as "the export failed" and falls
   * back to the print dialog. That would discard a PDF the server already
   * rendered successfully, over the label on it.
   */
  let name = 'resume.pdf';
  try {
    if (result) name = resumeFileName(result, 'pdf');
  } catch {
    // Keep the default.
  }
  link.download = name;
  link.click();
  /*
   * Revoked on the next task, not immediately. Safari begins the download
   * asynchronously after `click()`, and revoking in the same task cancels it —
   * the same call that works everywhere else silently downloads nothing there.
   */
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
