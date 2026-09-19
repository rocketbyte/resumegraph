import { Link } from 'react-router-dom';
import type { Availability, MeteredOperation } from '@cvgs/core';
import { Alert } from '../../ui/index.js';
import { PROVIDER_BILLING_URL } from './BillingNotices.js';
import './billing.css';

const SPENT: Record<MeteredOperation, string> = {
  run: 'You’ve used all your tailored resumes this month.',
  source_addition: 'You’ve used all your imports this month.',
};

/**
 * Why an AI action cannot start, and the way forward — said BEFORE the click
 * rather than as a refusal after it. Renders nothing while the action is
 * available or availability is unknown; the server stays the authority.
 */
export function UsageGate({
  operation,
  availability,
}: {
  operation: MeteredOperation;
  availability: Availability | null;
}) {
  if (!availability || availability.allowed) return null;

  if (availability.reason === 'plan_suspended') {
    return (
      <Alert tone="warning" className="usage-gate">
        <span>
          Your subscription is on hold after failed payments.{' '}
          <a href={PROVIDER_BILLING_URL} target="_blank" rel="noreferrer">
            Resolve it in PayPal
          </a>{' '}
          to continue.
        </span>
      </Alert>
    );
  }
  return (
    <Alert tone="info" className="usage-gate">
      <span>
        {SPENT[operation]} Your allowance renews next month
        {operation === 'run' ? ', or you can ' : '. '}
        {operation === 'run' ? (
          <Link to="/plans">get more now</Link>
        ) : (
          <Link to="/plans">See plans</Link>
        )}
        .
      </span>
    </Alert>
  );
}
