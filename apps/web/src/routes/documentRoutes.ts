import { lazy } from 'react';

/*
 * The two routes that render a resume as a DOCUMENT, code-split once and
 * mounted wherever a document is shown — the app's shell and the guest pages.
 *
 * Both pull in the template registry and the editor, the largest dependency in
 * the app and needed on exactly these screens. Loading it eagerly made every
 * other route — and every test that mounts the shell — pay for an editor it
 * never opens.
 */
export const SavedResume = lazy(() =>
  import('./SavedResume.js').then((m) => ({ default: m.SavedResume })),
);
export const EditResume = lazy(() =>
  import('./EditResume.js').then((m) => ({ default: m.EditResume })),
);

/**
 * Where a new document opens. A template chosen before it was made rides along
 * as `?template=`, which the editor adopts and saves (`useDesignerState`).
 */
export function editorPath(runId: string, template?: string): string {
  const query = template ? `?${new URLSearchParams({ template })}` : '';
  return `/resumes/${runId}/editor${query}`;
}
