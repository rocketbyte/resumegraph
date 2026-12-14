import { useEffect, useState } from 'react';
import type { AddSourceRequest, RunSummary } from '@resumegraph/core';
import { createResumeClient, type ResumeClient } from '../../api.js';
import { formatDate, m } from '../../i18n/index.js';
import { IconFileText, IconUpload } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { Dropzone } from '@/components/Dropzone';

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

export interface AddSourceDialogProps {
  open: boolean;
  busy?: boolean;
  /** Injectable for tests; supplies the finished runs that can be folded in. */
  resumeClient?: Pick<ResumeClient, 'listRuns'>;
  onAdd: (input: AddSourceRequest) => void;
  onClose: () => void;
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
export function AddSourceDialog({
  open,
  busy,
  resumeClient,
  onAdd,
  onClose,
}: AddSourceDialogProps) {
  const [runs, setRuns] = useState<RunSummary[]>([]);

  useEffect(() => {
    if (!open) return;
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
  }, [open, resumeClient]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
    >
      <DialogContent
        size="reading"
        className="sm:max-w-xl"
        showCloseButton={!busy}
        closeLabel={m.common_close()}
      >
        <DialogHeader>
          <DialogTitle className="text-(length:--text-lg) font-semibold">
            {m.source_heading()}
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="flex flex-col gap-(--space-5) text-(--color-text)">
          {runs.length > 0 && (
            <section aria-labelledby="source-made-here">
              <h3
                id="source-made-here"
                className="m-0 text-(length:--text-sm) font-semibold"
              >
                {m.source_made_here()}
              </h3>
              <DialogDescription className="mt-1 mb-(--space-3)">
                {m.source_made_here_note()}
              </DialogDescription>
              <ul className="m-0 grid max-h-[min(40vh,22rem)] grid-cols-[minmax(0,1fr)] list-none gap-(--space-2) overflow-y-auto overscroll-contain p-0 pe-1">
                {runs.map((run) => (
                  <li key={run.run_id}>
                    <button
                      type="button"
                      className="flex w-full cursor-pointer items-center gap-(--space-3) rounded-(--radius-md) border border-(--color-border) bg-transparent px-(--space-3) py-(--space-2) text-left text-inherit hover:not-disabled:border-(--color-accent) hover:not-disabled:bg-(--color-accent-weak) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) disabled:cursor-default disabled:opacity-60"
                      title={label(run)}
                      disabled={busy}
                      onClick={() => onAdd({ run_id: run.run_id })}
                    >
                      <IconFileText
                        size={16}
                        aria-hidden
                        className="shrink-0 text-(--color-text-muted)"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {label(run)}
                      </span>
                      {run.target_role && (
                        <span className="shrink-0 text-(length:--text-xs) text-(--color-text-muted)">
                          {formatDate(run.created_at)}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="source-elsewhere">
            <h3
              id="source-elsewhere"
              className="m-0 mb-(--space-2) text-(length:--text-sm) font-semibold"
            >
              {m.source_elsewhere()}
            </h3>
            <Dropzone
              label={m.source_upload_label()}
              className="p-(--space-4)"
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
              <span
                className="mb-(--space-1) inline-flex size-10 items-center justify-center rounded-(--radius-full) bg-(--color-accent-weak) text-(--color-accent)"
                aria-hidden="true"
              >
                <IconUpload size={22} />
              </span>
              <strong>{m.source_upload()}</strong>
              <span className="text-(length:--text-sm) text-(--color-text-muted)">
                {m.source_upload_hint()}
              </span>
            </Dropzone>
          </section>

          {busy && (
            <p
              className="m-0 flex items-center gap-(--space-2) text-(length:--text-sm) text-(--color-text-muted)"
              aria-live="polite"
            >
              <Spinner /> {m.source_working()}
            </p>
          )}
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {m.common_cancel()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
