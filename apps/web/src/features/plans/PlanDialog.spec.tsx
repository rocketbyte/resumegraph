import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PACKS, PLANS, type CheckoutItem, type UsageView } from '@cvgs/core';
import { PlanDialog } from './PlanDialog';

const usage: UsageView = {
  plan: 'free',
  limit: PLANS.free.limit,
  used: 1,
  remaining: 2,
  period: '2026-07',
  credits: 0,
  subscription: null,
};

function renderDialog(
  opts: {
    usage?: UsageView | null;
    intent?: CheckoutItem | null;
    onCheckout?: (item: CheckoutItem) => Promise<string>;
    navigate?: (url: string) => void;
  } = {},
) {
  const onCheckout =
    opts.onCheckout ?? vi.fn(async () => 'https://paypal.test/approve');
  const navigate = opts.navigate ?? vi.fn();
  render(
    <PlanDialog
      usage={opts.usage === undefined ? usage : opts.usage}
      intent={opts.intent ?? null}
      onCheckout={onCheckout}
      onClose={vi.fn()}
      navigate={navigate}
    />,
  );
  return { onCheckout, navigate };
}

describe('PlanDialog — presenting the catalog', () => {
  it('lists the plans cheapest first', () => {
    renderDialog();
    const names = screen
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(names).toEqual([
      PLANS.free.name,
      PLANS.starter.name,
      PLANS.pro.name,
      PACKS.single.name,
    ]);
  });

  it('states who each plan is for', () => {
    renderDialog();
    expect(screen.getByText(PLANS.starter.tagline)).toBeTruthy();
    expect(screen.getByText(PLANS.pro.tagline)).toBeTruthy();
  });

  it('emphasizes the plan the catalog features', () => {
    renderDialog();
    const flagged = screen.getByText('Most popular').closest('article');
    expect(flagged?.textContent).toContain(PLANS.pro.name);
    expect(flagged?.className).toContain('plan--featured');
  });

  it('distinguishes a single charge from a recurring one', () => {
    renderDialog();
    expect(screen.getByText('one-time')).toBeTruthy();
    expect(screen.getAllByText(`/ ${PLANS.pro.cadence}`).length).toBe(3);
    expect(screen.getByText('No subscription')).toBeTruthy();
  });

  it('advertises nothing the product does not do', () => {
    // The supplied design differentiated the tiers with export formats and beta
    // access. The tiers differ by allowance, which is metered and true.
    renderDialog();
    for (const claim of [/unlimited/i, /docx/i, /beta/i]) {
      expect(screen.queryByText(claim)).toBeNull();
    }
  });

  it('marks the current plan rather than offering to sell it', () => {
    renderDialog({ usage: { ...usage, plan: 'pro' } });
    const pro = screen.getByText(PLANS.pro.name).closest('article');
    expect(pro?.textContent).toContain('Current plan');
    expect(
      screen.queryByRole('button', { name: `Choose ${PLANS.pro.name}` }),
    ).toBeNull();
  });

  it('offers no purchase for the free tier, which is a cancellation', () => {
    renderDialog({ usage: { ...usage, plan: 'pro' } });
    const free = screen.getByText(PLANS.free.name).closest('article');
    expect(free?.textContent).toMatch(/if you cancel/i);
    expect(
      screen.queryByRole('button', { name: `Choose ${PLANS.free.name}` }),
    ).toBeNull();
  });
});

describe('PlanDialog — choosing', () => {
  it('sends the buyer to the provider for the plan they pick', async () => {
    const { onCheckout, navigate } = renderDialog();
    fireEvent.click(
      screen.getByRole('button', { name: `Choose ${PLANS.starter.name}` }),
    );
    await waitFor(() =>
      expect(onCheckout).toHaveBeenCalledWith({
        kind: 'subscription',
        plan: 'starter',
      }),
    );
    expect(navigate).toHaveBeenCalledWith('https://paypal.test/approve');
  });

  it('buys a one-time pack', async () => {
    const { onCheckout } = renderDialog();
    fireEvent.click(
      screen.getByRole('button', {
        name: `Buy ${PACKS.single.name.toLowerCase()}`,
      }),
    );
    await waitFor(() =>
      expect(onCheckout).toHaveBeenCalledWith({
        kind: 'one_time',
        pack: 'single',
      }),
    );
  });

  it('reports a failed start without implying a charge', async () => {
    renderDialog({
      onCheckout: vi.fn(async () => {
        throw new Error('nope');
      }),
    });
    fireEvent.click(
      screen.getByRole('button', { name: `Choose ${PLANS.pro.name}` }),
    );
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(
        /nothing was charged/i,
      ),
    );
    // Still usable — a failure here must not strand someone who wants to retry.
    expect(
      screen.getByRole('button', { name: `Choose ${PLANS.pro.name}` }),
    ).toBeTruthy();
  });
});

describe('PlanDialog — a plan named in the address', () => {
  const proIntent: CheckoutItem = { kind: 'subscription', plan: 'pro' };

  it('goes straight to approval without a second click', async () => {
    const { onCheckout, navigate } = renderDialog({ intent: proIntent });
    await waitFor(() => expect(onCheckout).toHaveBeenCalledWith(proIntent));
    expect(navigate).toHaveBeenCalledWith('https://paypal.test/approve');
  });

  it('does not re-purchase a plan the caller already holds', async () => {
    const { onCheckout } = renderDialog({
      usage: { ...usage, plan: 'pro' },
      intent: proIntent,
    });
    // Nothing to buy — the picker just shows Pro as current.
    await waitFor(() => expect(screen.getByText('Current plan')).toBeTruthy());
    expect(onCheckout).not.toHaveBeenCalled();
  });

  it('waits until the caller’s entitlements are known', async () => {
    const { onCheckout } = renderDialog({ usage: null, intent: proIntent });
    // With usage unknown an upgrade is indistinguishable from a re-purchase.
    await waitFor(() => expect(screen.getByText(PLANS.pro.name)).toBeTruthy());
    expect(onCheckout).not.toHaveBeenCalled();
  });

  it('starts at most one checkout per arrival', async () => {
    const onCheckout = vi.fn(async () => 'https://paypal.test/approve');
    const { rerender } = render(
      <PlanDialog
        usage={usage}
        intent={proIntent}
        onCheckout={onCheckout}
        onClose={vi.fn()}
        navigate={vi.fn()}
      />,
    );
    await waitFor(() => expect(onCheckout).toHaveBeenCalledTimes(1));
    // A re-render (StrictMode's double effect, a parent state change) must not
    // open a second approval flow.
    rerender(
      <PlanDialog
        usage={usage}
        intent={proIntent}
        onCheckout={onCheckout}
        onClose={vi.fn()}
        navigate={vi.fn()}
      />,
    );
    await waitFor(() => expect(onCheckout).toHaveBeenCalledTimes(1));
  });

  it('opens with nothing selected when no entry was named', async () => {
    const { onCheckout } = renderDialog({ intent: null });
    expect(screen.getByText(PLANS.starter.name)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onCheckout).not.toHaveBeenCalled();
  });
});
