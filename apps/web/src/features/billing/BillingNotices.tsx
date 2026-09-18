import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { planDetails, type UsageView } from '@cvgs/core';
import { Alert, ToastRegion, useToasts } from '../../ui/index.js';
import { useBilling } from './BillingProvider.js';
import { describeTransition, formatDay } from './transitions.js';
import './billing.css';

/** Where a PayPal subscriber updates the card or balance a subscription charges. */
export const PROVIDER_BILLING_URL = 'https://www.paypal.com/myaccount/autopay/';

/**
 * What the account's billing needs the owner to know, wherever they are.
 *
 * A standing problem — a failed charge, a suspended plan — is a banner that
 * stays until it is resolved, because it asks for something. A change that
 * already happened — a renewal, a scheduled switch — is a toast, said once.
 */
export function BillingNotices() {
  const billing = useBilling();
  const usage = billing?.usage ?? null;
  const { toasts, push } = useToasts(6000);
  const previous = useRef<UsageView | null>(null);

  useEffect(() => {
    if (!usage) return;
    const before = previous.current;
    previous.current = usage;
    if (!before) return;
    const message = describeTransition(before, usage);
    if (message) push(message);
  }, [usage, push]);

  const subscription = usage?.subscription;
  const name = usage ? planDetails(usage.plan).name : '';

  return (
    <>
      {subscription?.status === 'past_due' && (
        <Alert tone="warning" className="billing-banner">
          <span>
            <strong>Your last payment didn’t go through.</strong>{' '}
            {formatDay(subscription.payment_retry_at)
              ? `PayPal will try again on ${formatDay(subscription.payment_retry_at)}. `
              : 'PayPal will try again shortly. '}
            Your {name} plan keeps working meanwhile.{' '}
            <a href={PROVIDER_BILLING_URL} target="_blank" rel="noreferrer">
              Update your payment method
            </a>
          </span>
        </Alert>
      )}
      {subscription?.status === 'suspended' && (
        <Alert tone="danger" className="billing-banner">
          <span>
            <strong>Your subscription is on hold.</strong> Payments failed
            repeatedly, so your account is on the Free allowance until it’s
            resolved.{' '}
            <a href={PROVIDER_BILLING_URL} target="_blank" rel="noreferrer">
              Resolve it in PayPal
            </a>{' '}
            or <Link to="/plans">choose a plan</Link>.
          </span>
        </Alert>
      )}
      <ToastRegion toasts={toasts} />
    </>
  );
}
