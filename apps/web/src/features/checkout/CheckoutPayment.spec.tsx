import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PaymentDeclinedError } from '@resumegraph/core';
import { CheckoutRefusedError } from '../../api.js';
import { CheckoutPayment } from './CheckoutPayment.js';

/* Eligibility is per merchant account, so the stub makes it switchable. */
let eligible = true;
/* `submit()` rejects on a decline or an abandoned challenge — switchable too. */
let submitRejects = false;
const cardFieldsFormStub = {
  isEligible: () => eligible,
  submit: async () => {
    if (submitRejects) throw new Error('declined');
  },
};

/* The provider's `actions.restart()`, which a decline must NOT call. */
const restart = vi.fn();

vi.mock('@paypal/react-paypal-js', () => ({
  PayPalScriptProvider: ({ children }: { children?: unknown }) => (
    <div data-testid="paypal">{children as never}</div>
  ),
  /* Clicking it approves, so the confirm path is reachable from a test. */
  PayPalButtons: (props: {
    onApprove?: (d: unknown, actions: unknown) => void;
    createSubscription?: () => Promise<string>;
    onError?: (error: unknown) => void;
  }) => (
    <>
      <button
        data-testid="paypal-buttons"
        onClick={() => props.onApprove?.({ orderID: 'ORDER-1' }, { restart })}
      />
      {/* The provider starting a subscription, and reporting its rejection. */}
      <button
        data-testid="paypal-start"
        onClick={() => props.createSubscription?.().catch(props.onError)}
      />
    </>
  ),
  /*
   * Mirrors the REAL provider: when the merchant is ineligible it renders an
   * empty element and does NOT render its children. The previous mock rendered
   * children unconditionally, which is precisely why a "Pay by card" heading
   * over an empty box passed its tests.
   */
  PayPalCardFieldsProvider: ({
    children,
    onApprove,
  }: {
    children?: unknown;
    onApprove?: (d: { orderID: string }) => void;
  }) =>
    eligible ? (
      <div data-testid="card-fields">
        {children as never}
        {/* The provider approving a card submit; it has no restart action. */}
        <button
          data-testid="card-approve"
          onClick={() => onApprove?.({ orderID: 'ORDER-2' })}
        />
      </div>
    ) : (
      <div />
    ),
  PayPalNameField: () => <iframe title="Name on card" />,
  /* Also lets a test report the form valid, which enables the submit button. */
  PayPalNumberField: (props: {
    inputEvents?: { onChange?: (d: unknown) => void };
  }) => (
    <>
      <iframe title="Card number" />
      <button
        data-testid="make-valid"
        onClick={() =>
          props.inputEvents?.onChange?.({ isFormValid: true, errors: [] })
        }
      />
    </>
  ),
  PayPalExpiryField: () => <iframe title="Expiry" />,
  PayPalCVVField: () => <iframe title="Security code" />,
  usePayPalCardFields: () => ({ cardFieldsForm: cardFieldsFormStub }),
}));

const source = readFileSync(
  join(process.cwd(), 'src/features/checkout/CheckoutPayment.tsx'),
  'utf8',
);

beforeEach(() => {
  // A configured, card-eligible deployment. Both other cases are tested below.
  vi.stubEnv('VITE_PAYPAL_CLIENT_ID', 'test-client-id');
  eligible = true;
  submitRejects = false;
  restart.mockClear();
});

function renderPayment(
  item: Parameters<typeof CheckoutPayment>[0]['item'],
  /* What the SERVER says it applied. False is a decline, not a crash. */
  applied = true,
) {
  const onStartCheckout = vi.fn(async () => ({
    reference: 'REF-1',
    approval_url: 'https://paypal.test/approve',
  }));
  const onConfirm = vi.fn(async () => applied);
  const view = render(
    <CheckoutPayment
      item={item}
      onStartCheckout={onStartCheckout}
      onConfirm={onConfirm}
    />,
  );
  return { ...view, onStartCheckout, onConfirm };
}

describe('the product never handles card data', () => {
  it('renders provider frames and no input of our own', () => {
    const { container } = renderPayment({ kind: 'credits', quantity: 25 });
    expect(container.querySelector('input')).toBeNull();
    // Four fields, each a document the provider serves.
    expect(container.querySelectorAll('iframe')).toHaveLength(4);
    for (const title of [
      'Name on card',
      'Card number',
      'Expiry',
      'Security code',
    ]) {
      expect(screen.getByTitle(title)).toBeTruthy();
    }
  });
});

describe('the browser is not the authority on payment', () => {
  it('grants nothing itself — it asks the server to confirm', () => {
    const code = source.replace(/\/\*[\s\S]*?\*\//g, '');
    // The only thing an approval does is call back to the server.
    expect(code).toContain('onConfirm(reference)');
    // Nothing here writes entitlement.
    for (const granted of ['setUsage', 'credits +', 'plan =', 'entitlement']) {
      expect(code).not.toContain(granted);
    }
  });
});

describe('an unconfigured deployment is a state, not a crash', () => {
  it('says payments are unavailable and renders no payment control', () => {
    vi.stubEnv('VITE_PAYPAL_CLIENT_ID', '');
    renderPayment({ kind: 'credits', quantity: 25 });

    expect(screen.getByRole('status').textContent).toMatch(/aren.t available/i);
    expect(screen.queryByTestId('paypal-buttons')).toBeNull();
    expect(screen.queryByTestId('card-fields')).toBeNull();
  });
});

describe('a payment the server did not apply is not a payment', () => {
  /*
   * `onConfirm` resolves FALSE when the server confirmed and applied nothing.
   * Discarding that answer is how a declined card renders "Payment received".
   */
  it('does not report a decline as received', async () => {
    renderPayment({ kind: 'credits', quantity: 25 }, false);
    fireEvent.click(screen.getByTestId('paypal-buttons'));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(
        /didn’t go through/i,
      ),
    );
    expect(screen.queryByText(/payment received/i)).toBeNull();
  });

  it('reports a payment the server did apply', async () => {
    renderPayment({ kind: 'credits', quantity: 25 }, true);
    fireEvent.click(screen.getByTestId('paypal-buttons'));

    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(
        /payment received/i,
      ),
    );
  });
});

describe('a declined payment method is not a dead end', () => {
  function renderDeclining() {
    render(
      <CheckoutPayment
        item={{ kind: 'credits', quantity: 25 }}
        onStartCheckout={vi.fn(async () => ({
          reference: 'REF-1',
          approval_url: 'https://paypal.test/approve',
        }))}
        onConfirm={vi.fn(async () => {
          throw new PaymentDeclinedError();
        })}
      />,
    );
  }

  it('explains on the page instead of reopening the provider form', async () => {
    /*
     * The provider's overlay covers the page, so reopening it would show the
     * same form again with the explanation hidden behind it.
     */
    renderDeclining();
    fireEvent.click(screen.getByTestId('paypal-buttons'));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(
        /card was declined.*haven’t been charged/i,
      ),
    );
    expect(restart).not.toHaveBeenCalled();
    expect(screen.queryByText(/payment received/i)).toBeNull();
    // The controls stay, so the next click starts a fresh order.
    expect(screen.getByTestId('paypal-buttons')).toBeTruthy();
  });
});

describe('a rejected submit is told to the buyer', () => {
  /*
   * `submit()` rejects on a decline, an abandoned verification challenge, or a
   * network fault. Uncaught, that is an unhandled rejection and the buyer
   * watches the button stop spinning with nothing said.
   */
  it('says so instead of failing silently', async () => {
    submitRejects = true;
    renderPayment({ kind: 'credits', quantity: 25 });

    /* Report the form valid so the submit button is enabled. */
    fireEvent.click(screen.getByTestId('make-valid'));
    fireEvent.click(screen.getByRole('button', { name: 'Pay by card' }));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(
        /couldn’t complete the payment/i,
      ),
    );
  });
});

describe('a checkout the server refuses', () => {
  const pro = { kind: 'subscription', plan: 'pro', term: 'monthly' } as const;

  function refuse(code: string) {
    render(
      <CheckoutPayment
        item={pro}
        onStartCheckout={vi.fn(async () => {
          throw new CheckoutRefusedError(code);
        })}
        onConfirm={vi.fn(async () => true)}
      />,
    );
    fireEvent.click(screen.getByTestId('paypal-start'));
  }

  it('says the plan is already held instead of asking to try again', async () => {
    refuse('already_subscribed');
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /already have this plan/i,
    );
  });
});
