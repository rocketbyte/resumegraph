import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { planSourceAdditions, type UsageView } from '@cvgs/core';
import type {
  AccountClient,
  BillingClient,
  CareerProfileClient,
} from '../../api';
import { AddToProfileAction } from '../profile/AddToProfileAction';
import { BillingProvider } from './BillingProvider';

const spent: UsageView = {
  plan: 'free',
  limit: 3,
  used: 0,
  remaining: 3,
  source_additions_used: planSourceAdditions('free'),
  period: '2026-09',
  credits: 0,
  subscription: null,
};

function renderCard(usage: UsageView) {
  const addSource = vi.fn();
  const account = {
    getUsage: vi.fn(async () => usage),
  } as unknown as AccountClient;
  const billing = {
    listPurchases: vi.fn(async () => []),
  } as unknown as BillingClient;
  render(
    <MemoryRouter>
      <BillingProvider accountClient={account} billingClient={billing}>
        <AddToProfileAction
          runId="run-1"
          client={{ addSource } as unknown as CareerProfileClient}
        />
      </BillingProvider>
    </MemoryRouter>,
  );
  return { addSource };
}

describe('an AI action reflects availability before it is pressed', () => {
  it('is disabled, with the reason, once the allowance is spent', async () => {
    renderCard(spent);
    const button = screen.getByRole('button', {
      name: /add to career profile/i,
    });
    await waitFor(() => expect(button).toHaveProperty('disabled', true));
    expect(
      screen.getByText(/reached your (limit|allowance) for adding/i),
    ).toBeTruthy();
  });

  it('stays available while allowance remains', async () => {
    renderCard({ ...spent, source_additions_used: 0 });
    await waitFor(() =>
      expect(
        screen.queryByText(/reached your (limit|allowance) for adding/i),
      ).toBeNull(),
    );
    expect(
      screen.getByRole('button', { name: /add to career profile/i }),
    ).toHaveProperty('disabled', false);
  });
});
