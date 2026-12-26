import { render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { PLANS, availability, type UsageView } from '@resumegraph/core';
import type {
  AccountClient,
  BillingClient,
  CareerProfileClient,
} from '../../api';
import { AddToProfileAction } from '../profile/AddToProfileAction';
import { BillingProvider } from './BillingProvider';
import { UsageGate } from './UsageGate';

const spent: UsageView = {
  plan: 'free',
  limit: 3,
  used: 0,
  remaining: 3,
  source_additions_used: PLANS.free.source_additions,
  period: '2026-09',
  credits: 0,
  subscription: null,
};

function renderWith(usage: UsageView, children: ReactNode) {
  const account = {
    getUsage: vi.fn(async () => usage),
  } as unknown as AccountClient;
  const billing = {
    listPurchases: vi.fn(async () => []),
  } as unknown as BillingClient;
  render(
    <MemoryRouter>
      <BillingProvider accountClient={account} billingClient={billing}>
        {children}
      </BillingProvider>
    </MemoryRouter>,
  );
}

describe('an AI action reflects availability before it is pressed', () => {
  it('is disabled, with the reason, once the allowance is spent', async () => {
    renderWith(
      spent,
      <AddToProfileAction
        runId="run-1"
        client={{ addSource: vi.fn() } as unknown as CareerProfileClient}
      />,
    );
    const button = screen.getByRole('button', {
      name: /add to career profile/i,
    });
    await waitFor(() => expect(button).toHaveProperty('disabled', true));
    expect(
      screen.getByText(/reached your (limit|allowance) for adding/i),
    ).toBeTruthy();
  });

  it('says when a Pro account’s resumes return, and that the rest still works', async () => {
    const usage: UsageView = {
      plan: 'pro',
      limit: 300,
      used: 300,
      remaining: 0,
      period: '2026-12',
      credits: 0,
      subscription: null,
    };
    renderWith(
      usage,
      <UsageGate operation="run" availability={availability(usage, 'run')} />,
    );
    const said = await screen.findByText(/come back on January 1/i);
    expect(said.textContent).toMatch(
      /everything else keeps working: cover letters, translations, career profile, assessments/i,
    );
    expect(screen.getByRole('link', { name: /get more/i })).toBeTruthy();
  });
});
