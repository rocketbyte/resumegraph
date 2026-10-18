import { useEffect, useState } from 'react';
import type { AddSourceRequest, RunSummary } from '@resumegraph/core';
import { createResumeClient, type ResumeClient } from '../../api.js';
import { formatDate, m } from '../../i18n/index.js';
import { IconFileText, IconUpload } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Dropzone } from '@/components/Dropzone';
import { GlassPanel } from '@/components/GlassPanel';

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function label(run: RunSummary): string {
  if (run.target_role) return run.target_role;
  const when = new Date(run.created_at);
  return Number.isNaN(when.getTime())
    ? m.source_tailored()
    : m.source_tailored_on({ date: formatDate(when) });
}

export interface AddSourcePanelProps {
  busy?: boolean;
  /** Injectable for tests; supplies the finished runs that can be folded in. */
  resumeClient?: Pick<ResumeClient, 'listRuns'>;
  onAdd: (input: AddSourceRequest) => void;
  onCancel?: () => void;
  /** Overridden on the empty state, where this panel CREATES the record. */
  heading?: string;
  /** Said above the choices when the wording needs to differ from adding. */
  note?: string;
}

/**
 * The two ways to fold something into the record.
 *
 * The **resumes made here come first**, and they say they are free — because
 * they are: a finished run already holds a structured resume, so there is
 * nothing to extract, and if the deterministic matcher settles the merge there
 * is nothing to ask either. For an existing user that means their record starts
 * populated without anyone paying for the privilege of the product using data it
 * already had.
 */
export function AddSourcePanel({
  busy,
  resumeClient,
  onAdd,
  onCancel,
  heading = m.source_heading(),
  note,
}: AddSourcePanelProps) {
  const [runs, setRuns] = useState<RunSummary[]>([]);

  useEffect(() => {
    const client = resumeClient ?? createResumeClient();
    let alive = true;
    client
      .listRuns()
      .then((all) => {
        if (alive) setRuns(all.filter((r) => r.status === 'done'));
      })
      // A list that cannot load is a missing convenience, not a reason to block
      // the upload path — the same reasoning the intake picker recorded.
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [resumeClient]);

  return (
    <GlassPanel className="add-source">
      <h2 className="add-source__title">{heading}</h2>
      {note && <p className="add-source__note">{note}</p>}

      {runs.length > 0 && (
        <section className="add-source__section">
          <h3>{m.source_made_here()}</h3>
          <p className="add-source__note">{m.source_made_here_note()}</p>
          <ul className="add-source__runs">
            {runs.map((run) => (
              <li key={run.run_id}>
                <button
                  type="button"
                  className="add-source__run"
                  disabled={busy}
                  onClick={() => onAdd({ run_id: run.run_id })}
                >
                  <IconFileText size={16} />
                  <span>{label(run)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="add-source__section">
        <h3>{m.source_elsewhere()}</h3>
        <Dropzone
          label={m.source_upload_label()}
          accept=".pdf,.txt,text/plain,application/pdf"
          hasFile={false}
          onFile={(file) => {
            void (async () =>
              onAdd({
                content_type:
                  file.type === 'application/pdf'
                    ? 'application/pdf'
                    : 'text/plain',
                filename: file.name,
                data: await fileToBase64(file),
              }))();
          }}
        >
          <span className="intake__drop-icon" aria-hidden="true">
            <IconUpload size={26} />
          </span>
          <strong>{m.source_upload()}</strong>
          <span className="intake__hint">{m.source_upload_hint()}</span>
        </Dropzone>
      </section>

      {busy && (
        <p className="add-source__working" aria-live="polite">
          <Spinner /> {m.source_working()}
        </p>
      )}

      {onCancel && (
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={busy}>
          {m.common_cancel()}
        </Button>
      )}
    </GlassPanel>
  );
}
