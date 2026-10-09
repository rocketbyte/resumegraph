import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { VerifyEmailBanner } from './VerifyEmailBanner';

function renderBanner(recheck: () => Promise<boolean>) {
  const resend = vi.fn(async () => undefined);
  render(
    <VerifyEmailBanner
      email="ada@example.com"
      resend={resend}
      recheck={recheck}
    />,
  );
  return { resend };
}

describe('VerifyEmailBanner', () => {
  it('names the address and resends on request', async () => {
    const { resend } = renderBanner(async () => false);
    expect(screen.getByText(/ada@example.com/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /resend/i }));

    await waitFor(() => expect(screen.getByText(/sent/i)).toBeTruthy());
    expect(resend).toHaveBeenCalledTimes(1);
  });

  it('says so when the address is not verified yet', async () => {
    renderBanner(async () => false);
    fireEvent.click(screen.getByRole('button', { name: /verified/i }));
    await waitFor(() =>
      expect(screen.getByText(/isn’t verified yet/i)).toBeTruthy(),
    );
  });

  it('goes away once it is', async () => {
    renderBanner(async () => true);
    fireEvent.click(screen.getByRole('button', { name: /verified/i }));
    await waitFor(() =>
      expect(screen.queryByText(/ada@example.com/)).toBeNull(),
    );
  });
});
