import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PaymentDeclinedError } from '@cvgs/core';
import { BillingReturn } from './BillingReturn';

const renderReturn = (
  search: string,
  onConfirm = vi.fn(async (_ref: string) => true),
) => {
  render(
    <BillingReturn search={search} onConfirm={onConfirm} onDone={vi.fn()} />,
  );
  return { onConfirm };
};

describe('returning from the provider', () => {
  it('confirms a subscription approval', async () => {
    const { onConfirm } = renderReturn('?subscription_id=I-ABC');
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('I-ABC'));
    expect(await screen.findByText(/you’re all set/i)).toBeTruthy();
  });

  it('confirms a one-time order approval', async () => {
    // PayPal names an order's reference `token`, not `subscription_id`.
    const { onConfirm } = renderReturn('?token=ORDER-1');
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('ORDER-1'));
  });

  it('treats an abandoned checkout as neutral, not as a failure', async () => {
    // The buyer cancelled at the provider and came back with no reference.
    // Showing an error here would tell someone who chose not to pay that
    // something went wrong.
    const { onConfirm } = renderReturn('');
    expect(await screen.findByText(/nothing was charged/i)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('reassures rather than alarms when confirmation fails', async () => {
    // The webhook is the durable path. A failed confirm means "not yet", not
    // "your money is gone".
    renderReturn(
      '?token=ORDER-1',
      vi.fn(async () => {
        throw new Error('offline');
      }),
    );
    expect(
      await screen.findByText(/couldn’t confirm your payment yet/i),
    ).toBeTruthy();
    expect(screen.getByText(/will still go through/i)).toBeTruthy();
  });

  it('says a declined payment was declined, not that it will still land', async () => {
    // A decline never lands later — promising it would leave the buyer waiting.
    renderReturn(
      '?token=ORDER-1',
      vi.fn(async () => {
        throw new PaymentDeclinedError();
      }),
    );
    expect(await screen.findByText(/payment was declined/i)).toBeTruthy();
    expect(screen.getByText(/nothing was charged/i)).toBeTruthy();
    expect(screen.queryByText(/will still go through/i)).toBeNull();
  });

  it('confirms a billing-term switch as a change, not a purchase', async () => {
    const { onConfirm } = renderReturn(
      '?change=term&subscription_id=I-ABC&ba_token=B-1',
    );
    await waitFor(() =>
      expect(onConfirm).toHaveBeenCalledWith('I-ABC', 'term'),
    );
    expect(
      await screen.findByText(/billing switch is scheduled/i),
    ).toBeTruthy();
    expect(screen.getByText(/haven’t been charged today/i)).toBeTruthy();
  });

  it('says billing is unchanged when a switch was not approved', async () => {
    renderReturn(
      '?change=term&subscription_id=I-ABC',
      vi.fn(async () => false),
    );
    expect(await screen.findByText(/billing is unchanged/i)).toBeTruthy();
  });

  it('confirms once even when mounted twice', async () => {
    // StrictMode double-mounts in development; applying is idempotent server
    // side, but two answers flickering past the buyer is its own bug.
    const onConfirm = vi.fn(async () => true);
    const { rerender } = render(
      <BillingReturn
        search="?token=ORDER-1"
        onConfirm={onConfirm}
        onDone={vi.fn()}
      />,
    );
    rerender(
      <BillingReturn
        search="?token=ORDER-1"
        onConfirm={onConfirm}
        onDone={vi.fn()}
      />,
    );
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
  });
});
