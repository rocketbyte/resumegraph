import { useRef, useState } from 'react';
import { SUPPORTED_RESUME_TYPES } from '@resumegraph/core';
import { ImportError, type BlankRunClient } from '../api.js';
import {
  useAvailability,
  useBilling,
  useRefreshUsage,
} from '../features/billing/billingState.js';
import { UsageGate } from '../features/billing/UsageGate.js';
import { m } from '../i18n/index.js';
import { limitReached } from '../relativeTime.js';
import { IconPlus, IconUpload } from '@tabler/icons-react';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { Dropzone } from '@/components/Dropzone';

export interface StartResumeDialogProps {
  open: boolean;
  onClose: () => void;
  client: BlankRunClient;
  /** Handed the new document's id, whichever way it was made. */
  onCreated: (runId: string) => void;
  /**
   * A template chosen before arriving here (the landing page's gallery). Named
   * so the candidate knows both ways in will start in it.
   */
  templateName?: string;
}

/** What each failure means, in the one sentence that says what to do next. */
const FAILURE: Record<ImportError['reason'], (retryAfterS?: number) => string> =
  {
    unsupported: () => m.import_err_unsupported(),
    too_large: () => m.import_err_too_large(),
    /*
     * The scanned-document case, and why it has a sentence of its own. A
     * photographed or scanned resume carries no text to extract, so it would
     * otherwise produce an empty document that looks like the feature is broken —
     * and the candidate would have no idea it was the file rather than the app.
     */
    unreadable: () => m.import_err_unreadable(),
    quota_exceeded: () => m.import_err_quota(),
    rate_limited: (retryAfterS) => limitReached('import', retryAfterS),
    failed: () => m.import_err_failed(),
  };

/* One answer: the whole block is the target. On the import half it also
   overrides the drop zone's own layout, tint and dashed edge. */
const CHOICE =
  'flex w-full cursor-pointer flex-row items-start justify-start gap-(--space-3) rounded-lg border border-solid border-(--color-border) bg-(--color-surface) p-(--space-4) text-left [font:inherit] text-(--color-text) transition-[border-color,background] duration-(--dur-fast) ease-(--ease-out) hover:not-disabled:border-(--color-accent) hover:not-disabled:bg-(--color-accent-weak) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) disabled:cursor-progress disabled:opacity-65 data-drag-over:border-(--color-accent) data-drag-over:bg-(--color-accent-weak) data-drag-over:text-(--color-text)';

const MARK =
  'inline-flex size-10 flex-none items-center justify-center rounded-[999px] border border-(--color-accent-line) bg-(--color-accent-tint) text-(--color-accent)';

/**
 * The two ways to start a document, asked once.
 *
 * The tile that opens this is named for the QUESTION it asks — "New resume" —
 * rather than for one of the answers. That matters: a control labelled "blank"
 * which then asks whether blank was meant is a click that carries no
 * information and contradicts the label just pressed. Naming the tile for the
 * choice is what makes asking it honest.
 *
 * Both answers are on ONE screen, and the import half is a dropzone rather than
 * a button that opens another one. A candidate who has already decided should
 * not have to press twice, and a dialog whose second step is a file picker is
 * two dialogs wearing one title.
 *
 * ## Cost, stated before it is spent
 *
 * Blank is free and importing is a model call. Each option says which, here,
 * before either is chosen — not afterwards, and never only on the bill.
 *
 * @pii The file is the candidate's resume. It goes straight to the intake
 * endpoint that already stores resumes owner-scoped; this component keeps no
 * copy and the extracted text never passes through it.
 */
export function StartResumeDialog({
  open,
  onClose,
  client,
  onCreated,
  templateName,
}: StartResumeDialogProps) {
  const [busy, setBusy] = useState<'blank' | 'import' | null>(null);
  const [error, setError] = useState<string | null>(null);
  /* So a second attempt after a failure cannot be overtaken by the first. */
  const latest = useRef(0);
  const importAvailable = useAvailability('source_addition');
  const usage = useBilling()?.usage;
  const unlimited =
    usage?.source_additions_limit === null && !usage.allowance_ended;
  const refreshUsage = useRefreshUsage();

  async function startBlank() {
    if (busy) return;
    const attempt = ++latest.current;
    setBusy('blank');
    setError(null);
    try {
      const { run_id } = await client.createBlankRun();
      if (attempt === latest.current) onCreated(run_id);
    } catch {
      if (attempt !== latest.current) return;
      setError(m.start_err_retry());
      setBusy(null);
    }
  }

  async function startFromFile(file: File) {
    if (busy || importAvailable?.allowed === false) return;
    const attempt = ++latest.current;
    setBusy('import');
    setError(null);
    try {
      const { run_id } = await client.importResume(file);
      refreshUsage();
      if (attempt === latest.current) onCreated(run_id);
    } catch (e) {
      if (attempt !== latest.current) return;
      setError(
        e instanceof ImportError
          ? FAILURE[e.reason](e.retryAfterS)
          : m.import_err_failed(),
      );
      setBusy(null);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent showCloseButton={false} closeLabel={m.common_close()}>
        <DialogHeader>
          <DialogTitle>{m.start_title()}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {templateName && (
            <p className="mb-(--space-3) text-(length:--text-sm) text-(--color-text-muted)">
              {m.start_with_template({ template: templateName })}
            </p>
          )}
          <div className="grid gap-(--space-3)">
            <button
              type="button"
              className={CHOICE}
              onClick={() => void startBlank()}
              disabled={busy !== null}
            >
              <span className={MARK} aria-hidden="true">
                {busy === 'blank' ? <Spinner /> : <IconPlus size={22} />}
              </span>
              <span className="flex min-w-0 flex-col gap-(--space-1)">
                <span className="font-semibold">
                  {busy === 'blank' ? m.start_creating() : m.start_blank()}
                </span>
                <span className="text-xs/[1.5] text-(--color-text-muted)">
                  {m.start_blank_lede()}
                </span>
              </span>
            </button>

            {/*
             * A DROPZONE, not a button that opens one. Choosing this option and
             * choosing the file are the same intention, and splitting them across
             * two presses buys nothing.
             */}
            <Dropzone
              onFile={(f) => void startFromFile(f)}
              accept={SUPPORTED_RESUME_TYPES.join(',')}
              label={m.start_upload_label()}
              className={CHOICE}
            >
              <span className={MARK} aria-hidden="true">
                {busy === 'import' ? <Spinner /> : <IconUpload size={22} />}
              </span>
              <span className="flex min-w-0 flex-col gap-(--space-1)">
                <span className="font-semibold">
                  {busy === 'import' ? m.start_reading() : m.start_existing()}
                </span>
                <span className="text-xs/[1.5] text-(--color-text-muted)">
                  {unlimited
                    ? m.start_existing_lede_unlimited()
                    : m.start_existing_lede()}
                </span>
              </span>
            </Dropzone>
          </div>

          <UsageGate
            operation="source_addition"
            availability={importAvailable}
          />

          {error && (
            <p
              role="alert"
              className="mt-(--space-3) text-(length:--text-xs) text-(--color-danger)"
            >
              {error}
            </p>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
