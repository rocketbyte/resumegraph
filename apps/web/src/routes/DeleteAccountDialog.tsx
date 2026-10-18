import { useState } from 'react';
import type { AccountDeletionResponse } from '@resumegraph/core';
import { m } from '../i18n/index.js';
import { ReauthenticationFailedError, type SignInMethod } from '../auth.js';
import { ReauthenticationRequiredError } from '../api.js';
import { IconDownload } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface DeleteAccountDialogProps {
  open: boolean;
  onClose: () => void;
  /** The account's address — what the person types to confirm. */
  email: string;
  signInMethod: SignInMethod;
  /** Re-authenticates, then deletes. Rejects when either fails. */
  onDelete: (password?: string) => Promise<AccountDeletionResponse>;
  onExport?: () => void;
  /** Called once the person has read the outcome; signs them out. */
  onFinished: () => void;
}

type Phase =
  | { kind: 'confirm'; error?: 'reauth' | 'failed' }
  | { kind: 'deleting' }
  | { kind: 'done'; status: AccountDeletionResponse['status'] };

/**
 * Account deletion (`account-deletion`, #28). Says exactly what goes, what
 * stays and why, and what is forfeited — then asks for the address typed out
 * and a fresh sign-in, because this is the one action in the product that
 * cannot be taken back.
 */
export function DeleteAccountDialog({
  open,
  onClose,
  email,
  signInMethod,
  onDelete,
  onExport,
  onFinished,
}: DeleteAccountDialogProps) {
  const [typed, setTyped] = useState('');
  const [password, setPassword] = useState('');
  const [phase, setPhase] = useState<Phase>({ kind: 'confirm' });

  const confirmed =
    email !== '' && typed.trim().toLowerCase() === email.toLowerCase();
  const ready = confirmed && (signInMethod === 'google' || password.length > 0);

  async function submit() {
    setPhase({ kind: 'deleting' });
    try {
      const result = await onDelete(
        signInMethod === 'password' ? password : undefined,
      );
      setPhase({ kind: 'done', status: result.status });
    } catch (error) {
      const reauth =
        error instanceof ReauthenticationFailedError ||
        error instanceof ReauthenticationRequiredError;
      setPhase({ kind: 'confirm', error: reauth ? 'reauth' : 'failed' });
    }
  }

  if (phase.kind === 'done') {
    return (
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) onFinished();
        }}
      >
        <DialogContent showCloseButton={false} closeLabel={m.common_close()}>
          <DialogHeader>
            <DialogTitle>{m.delete_done_title()}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p role="status">
              {phase.status === 'erased'
                ? m.delete_done()
                : m.delete_scheduled()}
            </p>
          </DialogBody>
          <DialogFooter>
            <div className="mt-(--space-4) flex justify-end gap-(--space-2)">
              <Button onClick={onFinished}>{m.delete_finish()}</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  const deleting = phase.kind === 'deleting';
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !deleting) onClose();
      }}
    >
      <DialogContent
        size="reading"
        showCloseButton={!deleting}
        closeLabel={m.common_close()}
      >
        <DialogHeader>
          <DialogTitle>{m.delete_title()}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className="grid gap-(--space-5) pt-(--space-1)">
            <p className="leading-[1.55] text-(--color-text-muted)">
              {m.delete_lede()}
            </p>

            {/* The facts: one panel, one row each, hairlines between. */}
            <dl className="rounded-(--radius-xl) border border-(--color-border)">
              {[
                [m.delete_erased_label(), m.delete_erased()],
                [m.delete_kept_label(), m.delete_kept()],
                [m.delete_forfeit_label(), m.delete_forfeit()],
              ].map(([label, text]) => (
                <div
                  key={label}
                  className="grid gap-(--space-1) px-(--space-4) py-(--space-3) not-first:border-t not-first:border-(--color-border)"
                >
                  <dt className="text-(length:--text-sm) font-semibold text-(--color-text)">
                    {label}
                  </dt>
                  <dd className="text-(length:--text-sm) leading-[1.55] text-(--color-text-muted)">
                    {text}
                  </dd>
                </div>
              ))}
            </dl>

            {onExport && (
              <div className="flex flex-wrap items-center justify-between gap-x-(--space-4) gap-y-(--space-3)">
                <div className="grid flex-[1_1_16rem] gap-[2px] text-(length:--text-sm)">
                  <strong className="font-semibold text-(--color-text)">
                    {m.delete_export_first()}
                  </strong>
                  <span className="text-(--color-text-muted)">
                    {m.delete_export_detail()}
                  </span>
                </div>
                <Button variant="outline" size="sm" onClick={onExport}>
                  <IconDownload size={16} />
                  {m.settings_export_data()}
                </Button>
              </div>
            )}

            <div className="grid gap-(--space-4) border-t border-(--color-border) pt-(--space-5)">
              <Field>
                <FieldLabel>{m.delete_confirm_label()}</FieldLabel>
                <Input
                  value={typed}
                  placeholder={email}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e) => setTyped(e.target.value)}
                />
                {signInMethod === 'google' && (
                  <FieldDescription>{m.delete_google_hint()}</FieldDescription>
                )}
              </Field>
              {signInMethod === 'password' && (
                <Field>
                  <FieldLabel>{m.delete_password_label()}</FieldLabel>
                  <Input
                    type="password"
                    value={password}
                    autoComplete="current-password"
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Field>
              )}
              {phase.kind === 'confirm' && phase.error && (
                <p
                  className="text-(length:--text-sm) text-(--color-danger-ink)"
                  role="alert"
                >
                  {phase.error === 'reauth'
                    ? m.delete_reauth_failed()
                    : m.delete_failed()}
                </p>
              )}
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <div className="mt-(--space-5) flex flex-wrap justify-end gap-(--space-2) max-[30rem]:*:flex-[1_0_100%]">
            <Button variant="outline" disabled={deleting} onClick={onClose}>
              {m.delete_keep()}
            </Button>
            <Button
              variant="destructive"
              disabled={!ready || deleting}
              loading={deleting}
              onClick={() => void submit()}
            >
              {deleting ? m.delete_deleting() : m.delete_submit()}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
