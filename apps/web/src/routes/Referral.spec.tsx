import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type {
  ReferralInvite as Invite,
  ReferralOverview,
  ReferralPreview,
  ReferralSummary,
} from '@resumegraph/core';
import { ReferralClaimError, type ReferralClient } from '../api/referral.js';
import { Referral } from './Referral.js';
import { ReferralInvite } from './ReferralInvite.js';
import { PublicInvite } from '../features/referral/PublicInvite.js';
import { rememberInvite } from '../features/referral/inviteCode.js';

const EMPTY: ReferralSummary = {
  people: { total: 0, paying: 0, free: 0, ended: 0 },
  earnings: {
    currency: 'USD',
    pending_cents: 0,
    payable_cents: 0,
    paid_cents: 0,
    earned_cents: 0,
    expected_cents: 0,
    estimated_cents: 0,
  },
  rows: [],
};

const overview = (over: Partial<ReferralOverview> = {}): ReferralOverview => ({
  code: null,
  summary: EMPTY,
  invited: null,
  can_claim: false,
  ...over,
});

const PREVIEW: ReferralPreview = {
  code: 'K7QM4XRD',
  referrer: 'Ana G.',
  expires_at: '2099-01-14T00:00:00Z',
  live: true,
  offers: [
    { key: 'pro:monthly', item: 'monthly', percent: 20 },
    { key: 'pro:quarterly', item: 'quarterly', percent: 25 },
    { key: 'credits', item: 'credits', percent: 15 },
  ],
};

const INVITED: Invite = {
  code: 'K7QM4XRD',
  tier: 'full',
  until: '2026-12-15T00:00:00Z',
  ends: '2027-01-14T00:00:00Z',
  offers: [
    { key: 'pro:monthly', item: 'monthly', percent: 20 },
    { key: 'credits', item: 'credits', percent: 15 },
  ],
};

function fakeClient(
  overviews: ReferralOverview[],
  claim: ReferralClient['claim'] = vi.fn(),
  preview: ReferralPreview | null = PREVIEW,
): ReferralClient {
  let call = 0;
  return {
    overview: vi.fn(
      async () => overviews[Math.min(call++, overviews.length - 1)],
    ),
    createCode: vi.fn(async () => ({
      code: 'K7QM4XRD',
      owner_id: 'ana',
      created_at: '2026-11-15T00:00:00Z',
      expires_at: '2027-01-14T00:00:00Z',
      uses: 0,
    })),
    claim,
    preview: vi.fn(async () => preview),
  };
}

describe('the referral page (#160)', () => {
  it('makes a code, then shows who uses it and the estimated earnings', async () => {
    const client = fakeClient([
      overview(),
      overview({
        code: {
          code: 'K7QM4XRD',
          expires_at: '2099-01-14T00:00:00Z',
          uses: 3,
        },
        summary: {
          people: { total: 3, paying: 1, free: 1, ended: 1 },
          earnings: {
            currency: 'USD',
            pending_cents: 719,
            payable_cents: 300,
            paid_cents: 0,
            earned_cents: 1019,
            expected_cents: 9889,
            estimated_cents: 10908,
          },
          rows: [
            {
              name: 'Maria G.',
              joined_at: '2026-11-10T00:00:00Z',
              status: 'paying',
              earned_cents: 719,
            },
            {
              name: null,
              joined_at: '2026-11-09T00:00:00Z',
              status: 'free',
              earned_cents: 0,
            },
          ],
        },
      }),
    ]);
    render(
      <MemoryRouter>
        <Referral client={client} />
      </MemoryRouter>,
    );

    fireEvent.click(
      await screen.findByRole('button', { name: /create my code/i }),
    );

    expect(await screen.findByText('K7QM-4XRD')).toBeTruthy();
    expect(client.createCode).toHaveBeenCalledOnce();
    expect(
      screen.getByRole('textbox', { name: /referral link/i }),
    ).toHaveProperty('value', `${window.location.origin}/invite/K7QM4XRD`);

    const people = screen.getByRole('region', {
      name: /people using your code/i,
    });
    expect(within(people).getByText('3')).toBeTruthy();
    expect(within(people).getByText(/1 paying/)).toBeTruthy();

    const earnings = screen.getByRole('region', {
      name: /estimated earnings/i,
    });
    expect(within(earnings).getByText('$109.08')).toBeTruthy();
    expect(within(earnings).getByText(/\$10\.19 earned so far/)).toBeTruthy();

    const list = screen.getByRole('region', {
      name: /people who used your code/i,
    });
    expect(within(list).getByText('Maria G.')).toBeTruthy();
    expect(within(list).getByText('Paying')).toBeTruthy();
    // A person without a name is never shown by anything else.
    expect(within(list).getByText('A member')).toBeTruthy();
  });

  it('applies a code someone shared, and says why one is refused', async () => {
    const claim = vi
      .fn<ReferralClient['claim']>()
      .mockRejectedValueOnce(new ReferralClaimError('code_expired'))
      .mockResolvedValueOnce({ invited: null });
    const client = fakeClient(
      [overview({ can_claim: true }), overview({ invited: INVITED })],
      claim,
    );
    render(
      <MemoryRouter>
        <Referral client={client} />
      </MemoryRouter>,
    );

    const field = await screen.findByLabelText(/have a referral code/i);
    fireEvent.change(field, { target: { value: 'k7qm-4xrd' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/expired/i);

    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(
      await screen.findByText(/up to 20% off your first payment/i),
    ).toBeTruthy();
    expect(claim).toHaveBeenLastCalledWith('k7qm-4xrd');
  });
});

describe('an invite link (#160)', () => {
  const visit = (client: ReferralClient) =>
    render(
      <MemoryRouter initialEntries={['/invite/K7QM4XRD']}>
        <Routes>
          <Route
            path="/invite/:code"
            element={<ReferralInvite client={client} />}
          />
          <Route path="/upgrade" element={<h1>Plans</h1>} />
        </Routes>
      </MemoryRouter>,
    );

  it('names the referrer and the discount per plan, and applying it opens the plans', async () => {
    const claim = vi.fn(async () => ({ invited: INVITED }));
    const client = fakeClient([overview({ can_claim: true })], claim);
    visit(client);

    expect(
      await screen.findByRole('heading', { name: /ana g\. invited you/i }),
    ).toBeTruthy();
    expect(screen.getByText(/your code: K7QM-4XRD/i)).toBeTruthy();
    const offers = screen.getByRole('list', { name: /your discount/i });
    expect(
      within(offers)
        .getByText(/quarterly/i)
        .closest('li')?.textContent,
    ).toMatch(/25% off/);
    // Opening a link while signed in binds the account to nobody.
    expect(claim).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /apply code/i }));
    expect(await screen.findByRole('heading', { name: 'Plans' })).toBeTruthy();
    expect(claim).toHaveBeenCalledExactlyOnceWith('K7QM4XRD');
  });

  it('applies the code for an account that signed up from the invite, and opens the plans', async () => {
    const claim = vi.fn(async () => ({ invited: INVITED }));
    rememberInvite('K7QM4XRD');
    visit(fakeClient([overview({ can_claim: true })], claim));

    expect(await screen.findByRole('heading', { name: 'Plans' })).toBeTruthy();
    expect(claim).toHaveBeenCalledExactlyOnceWith('K7QM4XRD');
  });

  it('says why a code cannot be applied', async () => {
    visit(
      fakeClient([overview({ can_claim: true })], async () => {
        throw new ReferralClaimError('own_code');
      }),
    );
    fireEvent.click(await screen.findByRole('button', { name: /apply code/i }));
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /your own code/i,
    );
  });

  it('offers nothing to apply on a paid plan or after a code was used', async () => {
    visit(fakeClient([overview({ can_claim: false })]));
    expect(
      await screen.findByText(/without an active subscription/i),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: /apply code/i })).toBeNull();
  });

  it('shows a signed-out visitor the invite and leads to sign-up', async () => {
    const onContinue = vi.fn();
    render(
      <PublicInvite
        code="K7QM4XRD"
        onContinue={onContinue}
        client={fakeClient([overview()])}
      />,
    );
    expect(
      await screen.findByRole('heading', { name: /ana g\. invited you/i }),
    ).toBeTruthy();
    expect(screen.getByText(/up to 25% off your first payment/i)).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: /create a free account/i }),
    );
    expect(onContinue).toHaveBeenCalledOnce();
  });
});
