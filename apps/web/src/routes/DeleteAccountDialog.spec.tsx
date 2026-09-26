import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AccountDeletionResponse } from '@cvgs/core';
import { DeleteAccountDialog } from './DeleteAccountDialog';
import { ReauthenticationFailedError } from '../auth.js';

const EMAIL = 'ada@example.com';

function renderDialog(
  opts: {
    signInMethod?: 'google' | 'password';
    onDelete?: (password?: string) => Promise<AccountDeletionResponse>;
  } = {},
) {
  const onDelete =
    opts.onDelete ??
    vi.fn(async (): Promise<AccountDeletionResponse> => ({ status: 'erased' }));
  const onFinished = vi.fn();
  render(
    <DeleteAccountDialog
      open
      onClose={vi.fn()}
      email={EMAIL}
      signInMethod={opts.signInMethod ?? 'password'}
      onDelete={onDelete}
      onFinished={onFinished}
    />,
  );
  return { onDelete, onFinished };
}

const deleteButton = () =>
  screen.getByRole('button', { name: /delete account/i }) as HTMLButtonElement;

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('DeleteAccountDialog', () => {
  it('stays disabled until the address is typed and the password given', () => {
    renderDialog();
    expect(deleteButton().disabled).toBe(true);

    type(/type .* to confirm/i, 'someone@else.com');
    type(/password/i, 'secret');
    expect(deleteButton().disabled).toBe(true);

    type(/type .* to confirm/i, ` ${EMAIL.toUpperCase()} `);
    expect(deleteButton().disabled).toBe(false);
  });

  it('asks a Google account for no password', () => {
    renderDialog({ signInMethod: 'google' });
    expect(screen.queryByLabelText(/password/i)).toBeNull();
    type(/type .* to confirm/i, EMAIL);
    expect(deleteButton().disabled).toBe(false);
  });

  it('states what is kept and what is forfeited before anything is deleted', () => {
    renderDialog();
    expect(screen.getByText(/10 years/i)).toBeTruthy();
    expect(screen.getByText(/credits .* forfeited/i)).toBeTruthy();
  });

  it('deletes with the password and signs out once the person has read the result', async () => {
    const { onDelete, onFinished } = renderDialog();
    type(/type .* to confirm/i, EMAIL);
    type(/password/i, 'secret');
    fireEvent.click(deleteButton());

    await waitFor(() =>
      expect(screen.getByText(/your account has been deleted/i)).toBeTruthy(),
    );
    expect(onDelete).toHaveBeenCalledWith('secret');
    expect(onFinished).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /finish/i }));
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it('says the server will finish a deletion it scheduled', async () => {
    renderDialog({
      signInMethod: 'google',
      onDelete: async () => ({ status: 'scheduled', reference: 'r' }),
    });
    type(/type .* to confirm/i, EMAIL);
    fireEvent.click(deleteButton());
    await waitFor(() =>
      expect(screen.getByText(/finish removing everything/i)).toBeTruthy(),
    );
  });

  it('keeps the dialog open and explains a failed sign-in', async () => {
    renderDialog({
      onDelete: async () => {
        throw new ReauthenticationFailedError();
      },
    });
    type(/type .* to confirm/i, EMAIL);
    type(/password/i, 'wrong');
    fireEvent.click(deleteButton());
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(
        /couldn’t confirm it’s you/i,
      ),
    );
    expect(deleteButton()).toBeTruthy();
  });
});
