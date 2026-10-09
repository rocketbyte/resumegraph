import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PaymentDeclinedError } from '@cvgs/core';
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
const cardFieldsSource = readFileSync(
  join(process.cwd(), 'src/features/checkout/CardFields.tsx'),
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
  /*
   * The strongest available assertion is about the SOURCE. Card entry is a set
   * of provider-origin iframes, so a test that queried the DOM would find
   * nothing either way — what must never exist is an input of ours.
   */
  it('defines no input of its own anywhere in the payment flow', () => {
    /*
     * Naming the provider's field COMPONENTS is unavoidable and harmless — a
     * component name is not card data. What must not exist is an input of ours
     * or any read of a value out of one.
     */
    for (const file of [source, cardFieldsSource]) {
      const code = file
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      expect(code).not.toMatch(/<input/i);
      expect(code).not.toMatch(/\.value\b/);
      expect(code).not.toMatch(/document\.(querySelector|getElementById)/);
    }
  });

  it('reads no value out of a card field', () => {
    const code = source.replace(/\/\*[\s\S]*?\*\//g, '');
    // No handler pulls a value from a field and no state holds one.
    expect(code).not.toMatch(/\.value\b/);
    expect(code).not.toMatch(/onChange=\{/);
  });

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

describe('card fields are offered only where they can complete', () => {
  it('offers card fields for a one-time purchase', () => {
    renderPayment({ kind: 'credits', quantity: 25 });
    expect(screen.getByTestId('card-fields')).toBeTruthy();
    expect(screen.getByTestId('paypal-buttons')).toBeTruthy();
  });

  /*
   * The provider's card component creates ORDERS: its options are
   * `createOrder` XOR `createVaultSetupToken`, and its approval data carries an
   * order id. Presenting card fields for a subscription would offer a payment
   * method that fails on submission.
   */
  it('offers only the provider control for a subscription', () => {
    renderPayment({ kind: 'subscription', plan: 'pro', term: 'quarterly' });
    expect(screen.queryByTestId('card-fields')).toBeNull();
    expect(screen.getByTestId('paypal-buttons')).toBeTruthy();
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

  it('never names a price', () => {
    const code = source.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code).not.toMatch(/amount|total|price|_cents/i);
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

describe('cards are withdrawn when the merchant cannot take them', () => {
  /*
   * Advanced card processing is enabled per account. Where the provider says
   * this merchant is ineligible, offering a card form that cannot submit is
   * worse than offering none — the branded control is the route.
   */
  it('hides the card form and keeps the provider control', () => {
    eligible = false;
    renderPayment({ kind: 'credits', quantity: 25 });

    expect(screen.queryByTitle('Card number')).toBeNull();
    expect(screen.getByTestId('paypal-buttons')).toBeTruthy();
  });

  /*
   * The provider renders an empty element and never mounts its children when
   * the merchant is ineligible, so a child cannot report the state that stops
   * it existing. Anything kept OUTSIDE the provider therefore survives it —
   * which is how a heading and an "or" divider came to sit above an empty box.
   */
  it('takes the heading and the divider down with the fields', () => {
    eligible = false;
    renderPayment({ kind: 'credits', quantity: 25 });

    expect(screen.queryByText('Pay by card')).toBeNull();
    expect(screen.queryByText('or')).toBeNull();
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

  it('says the same when the card form was declined', async () => {
    renderDeclining();
    fireEvent.click(screen.getByTestId('card-approve'));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(
        /card was declined.*try another card/i,
      ),
    );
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

  it('says nothing when the submit resolves', async () => {
    renderPayment({ kind: 'credits', quantity: 25 });

    fireEvent.click(screen.getByTestId('make-valid'));
    const submit = screen.getByRole('button', {
      name: 'Pay by card',
    }) as HTMLButtonElement;
    fireEvent.click(submit);

    /*
     * Waits for the button to come back OUT of its busy state, not merely for
     * it to exist — it always exists. Asserting on presence would let this pass
     * before the submit had settled, which is the one moment it could not
     * possibly have reported an error yet.
     */
    await waitFor(() => expect(submit.disabled).toBe(false));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('the frame style bridge', () => {
  /*
   * A frame is a separate document: our stylesheet and our custom properties
   * do not reach inside it. Passing `var(--color-text)` across would resolve
   * against a document that has never seen our tokens and silently paint
   * nothing — so the values must be RESOLVED to concrete strings first.
   */
  it('sends no custom property across the frame boundary', () => {
    const styleFn = cardFieldsSource.slice(
      cardFieldsSource.indexOf('function readFieldStyle'),
      cardFieldsSource.indexOf('/** What each provider error code means'),
    );
    expect(styleFn).not.toMatch(/var\(--/);
    // It reads them off the document instead.
    expect(styleFn).toContain('getComputedStyle');
    // And every token read has a literal fallback, for a document with none.
    expect(styleFn).toContain('fallback');
  });

  it('re-resolves when the theme changes', () => {
    // A frame cannot inherit a theme flip, so it has to be pushed one; without
    // this a dark screen keeps the light theme's ink inside the card fields.
    expect(cardFieldsSource).toContain('themeController.subscribe');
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

  it('keeps the generic message for a refusal it has no words for', async () => {
    refuse('not_purchasable');
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /couldn’t start the payment/i,
    );
  });
});
