import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { planDetails, type UsageView } from '@cvgs/core';
import { ToastRegion, useToasts } from '../../ui/index.js';
import { useBilling } from './BillingProvider.js';
import { describeTransition, formatDay } from './transitions.js';
import './billing.css';
import { m, rich } from '../../i18n/index.js';
import { Alert } from '@/components/ui/alert';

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
        <Alert variant="warning" className="billing-banner">
          <span>
            <strong>{m.notice_past_due()}</strong>{' '}
            {formatDay(subscription.payment_retry_at)
              ? m.notice_retry_on({
                  date: formatDay(subscription.payment_retry_at) ?? '',
                })
              : m.notice_retry_soon()}{' '}
            {m.notice_keeps_working({ plan: name })}{' '}
            <a href={PROVIDER_BILLING_URL} target="_blank" rel="noreferrer">
              {m.notice_update_payment()}
            </a>
          </span>
        </Alert>
      )}
      {subscription?.status === 'suspended' && (
        <Alert variant="destructive" className="billing-banner">
          <span>
            <strong>{m.notice_suspended()}</strong>{' '}
            {rich(m.notice_suspended_body, {
              resolve: (
                <a href={PROVIDER_BILLING_URL} target="_blank" rel="noreferrer">
                  {m.notice_resolve_paypal()}
                </a>
              ),
              choose: <Link to="/upgrade">{m.notice_choose_plan()}</Link>,
            })}
          </span>
        </Alert>
      )}
      <ToastRegion toasts={toasts} />
    </>
  );
}
