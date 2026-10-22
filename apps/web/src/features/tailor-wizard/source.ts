import {
  resumeObjectToText,
  type ResumeIntakeRequest,
  type ResumeObject,
} from '@resumegraph/core';
import { fileToBase64 } from '../../components/IntakePanel.js';

/**
 * Where this run's experience comes from. Exactly one at a time, so the résumé
 * a run is built from is never ambiguous — the rule the intake always had.
 */
export type SourceKind = 'record' | 'file' | 'built';

export interface Source {
  kind: SourceKind;
  file: File | null;
  built: ResumeObject | null;
}

export const NO_SOURCE: Source = { kind: 'file', file: null, built: null };

/** Whether the chosen source can start a run. */
export const sourceReady = (s: Source, hasRecord: boolean): boolean =>
  s.kind === 'record' ? hasRecord : s.kind === 'file' ? !!s.file : !!s.built;

/**
 * The intake request for the source; `null` means "tailor from my career
 * record", which the server reads itself rather than having the browser send
 * the résumé back.
 */
export async function intakeOf(s: Source): Promise<ResumeIntakeRequest | null> {
  if (s.kind === 'record') return null;
  if (s.kind === 'built' && s.built) {
    return { resume_text: resumeObjectToText(s.built) };
  }
  if (s.file) {
    return {
      content_type:
        s.file.type === 'application/pdf' ? 'application/pdf' : 'text/plain',
      filename: s.file.name,
      data: await fileToBase64(s.file),
    };
  }
  return null;
}
