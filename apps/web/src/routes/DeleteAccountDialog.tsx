import { useState } from 'react';
import type { AccountDeletionResponse } from '@cvgs/core';
import { Button, Dialog, Field, Input } from '../ui/index.js';
import './delete-account.css';
import { m } from '../i18n/index.js';
import { ReauthenticationFailedError, type SignInMethod } from '../auth.js';
import { ReauthenticationRequiredError } from '../api.js';
import { IconDownload } from '@tabler/icons-react';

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
        closable={false}
        onClose={onFinished}
        title={m.delete_done_title()}
        footer={
          <div className="dialog-actions">
            <Button onClick={onFinished}>{m.delete_finish()}</Button>
          </div>
        }
      >
        <p role="status">
          {phase.status === 'erased' ? m.delete_done() : m.delete_scheduled()}
        </p>
      </Dialog>
    );
  }

  const deleting = phase.kind === 'deleting';
  return (
    <Dialog
      open={open}
      onClose={deleting ? () => undefined : onClose}
      closable={!deleting}
      size="reading"
      className="delete-account-dialog"
      title={m.delete_title()}
      footer={
        <div className="dialog-actions">
          <Button variant="secondary" disabled={deleting} onClick={onClose}>
            {m.delete_keep()}
          </Button>
          <Button
            variant="danger"
            disabled={!ready || deleting}
            loading={deleting}
            onClick={() => void submit()}
          >
            {deleting ? m.delete_deleting() : m.delete_submit()}
          </Button>
        </div>
      }
    >
      <div className="delete-account">
        <p className="delete-account__lede">{m.delete_lede()}</p>

        <dl className="delete-account__summary">
          <div className="delete-account__row">
            <dt>{m.delete_erased_label()}</dt>
            <dd>{m.delete_erased()}</dd>
          </div>
          <div className="delete-account__row">
            <dt>{m.delete_kept_label()}</dt>
            <dd>{m.delete_kept()}</dd>
          </div>
          <div className="delete-account__row">
            <dt>{m.delete_forfeit_label()}</dt>
            <dd>{m.delete_forfeit()}</dd>
          </div>
        </dl>

        {onExport && (
          <div className="delete-account__export">
            <div className="delete-account__export-text">
              <strong>{m.delete_export_first()}</strong>
              <span>{m.delete_export_detail()}</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              iconLeft={<IconDownload size={16} />}
              onClick={onExport}
            >
              {m.settings_export_data()}
            </Button>
          </div>
        )}

        <div className="delete-account__confirm">
          <Field
            label={m.delete_confirm_label()}
            hint={
              signInMethod === 'google' ? m.delete_google_hint() : undefined
            }
          >
            {({ id, describedBy }) => (
              <Input
                id={id}
                aria-describedby={describedBy}
                value={typed}
                placeholder={email}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setTyped(e.target.value)}
              />
            )}
          </Field>
          {signInMethod === 'password' && (
            <Field label={m.delete_password_label()}>
              {({ id }) => (
                <Input
                  id={id}
                  type="password"
                  value={password}
                  autoComplete="current-password"
                  onChange={(e) => setPassword(e.target.value)}
                />
              )}
            </Field>
          )}
          {phase.kind === 'confirm' && phase.error && (
            <p className="delete-account__error" role="alert">
              {phase.error === 'reauth'
                ? m.delete_reauth_failed()
                : m.delete_failed()}
            </p>
          )}
        </div>
      </div>
    </Dialog>
  );
}
