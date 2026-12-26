import { Link } from 'react-router-dom';
import {
  allowanceReturnsOn,
  unlimitedWork,
  type Availability,
  type MeteredOperation,
} from '@resumegraph/core';
import { useAccountPrompt } from './accountPrompt.js';
import { useBilling } from './billingState.js';
import { PROVIDER_BILLING_URL } from './BillingNotices.js';
import { formatDay, m, rich } from '../../i18n/index.js';
import { unlimitedList } from '../../i18n/core-text.js';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

const GATE =
  'my-(--space-3) [&_a]:font-semibold [&_a]:text-inherit [&_a]:underline';

const SPENT: Record<MeteredOperation, () => string> = {
  run: m.gate_spent_run,
  // A letter is only ever refused where letters draw on the resumes.
  cover_letter: m.gate_spent_run,
  source_addition: m.gate_spent_import,
  translation: m.gate_spent_translation,
  assessment: m.gate_grant_spent_assessment,
};

/* Free's grant: it does not come back next month, so no line says it will. */
const GRANT_SPENT: Record<MeteredOperation, () => string> = {
  run: m.gate_grant_spent_run,
  cover_letter: m.gate_grant_spent_run,
  source_addition: m.gate_grant_spent_import,
  translation: m.gate_grant_spent_translation,
  assessment: m.gate_grant_spent_assessment,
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
  const requestAccount = useAccountPrompt();
  const usage = useBilling()?.usage;
  if (!availability || availability.allowed) return null;

  const resumes = operation === 'run' || operation === 'cover_letter';
  /* What still works with the resumes used up: said only where letters do too. */
  const list =
    operation === 'run' &&
    usage &&
    !usage.allowance_ended &&
    unlimitedWork(usage.plan).includes('cover_letter')
      ? unlimitedList(usage.plan)
      : null;
  const keepsWorking = list ? `${m.gate_keeps_working({ list })} ` : '';
  const returnsOn = usage ? allowanceReturnsOn(usage) : null;

  /* A guest has made what a guest may make: no counts, just the way on. */
  if (availability.reason === 'account_required') {
    return (
      <Alert className={cn(GATE, 'items-center justify-between')}>
        <span>{m.gate_account_required()}</span>
        {requestAccount && (
          <Button size="sm" onClick={requestAccount}>
            {m.gate_create_account()}
          </Button>
        )}
      </Alert>
    );
  }

  if (availability.reason === 'plan_suspended') {
    return (
      <Alert variant="warning" className={GATE}>
        <span>
          {rich(m.gate_suspended, {
            resolve: (
              <a href={PROVIDER_BILLING_URL} target="_blank" rel="noreferrer">
                {m.notice_resolve_paypal()}
              </a>
            ),
          })}
        </span>
      </Alert>
    );
  }
  if (availability.reason === 'grant_spent') {
    return (
      <Alert className={GATE}>
        <span>
          {GRANT_SPENT[operation]()}{' '}
          {resumes
            ? rich(m.gate_grant_more_run, {
                more: <Link to="/upgrade">{m.gate_get_more()}</Link>,
              })
            : rich(
                operation === 'assessment'
                  ? m.gate_grant_more_assessment
                  : m.gate_grant_more_import,
                { plans: <Link to="/upgrade">{m.plan_see_plans()}</Link> },
              )}
        </span>
      </Alert>
    );
  }
  /* A cancelled plan: its allowance does not come back, so nothing says it will. */
  if (availability.reason === 'allowance_ended') {
    return (
      <Alert className={GATE}>
        <span>
          {keepsWorking}
          {resumes
            ? rich(m.gate_ended_run, {
                more: <Link to="/upgrade">{m.gate_get_more()}</Link>,
              })
            : rich(m.gate_ended_import, {
                plans: <Link to="/upgrade">{m.plan_see_plans()}</Link>,
              })}
        </span>
      </Alert>
    );
  }
  return (
    <Alert className={GATE}>
      <span>
        {SPENT[operation]()}{' '}
        {resumes && returnsOn
          ? /* The day itself, worked out from the period the meter counts by. */
            m.plan_returns_on({
              date: formatDay(returnsOn, { month: 'long', day: 'numeric' }),
            }) + ' '
          : null}
        {keepsWorking}
        {resumes
          ? rich(returnsOn ? m.gate_grant_more_run : m.gate_renews_run, {
              more: <Link to="/upgrade">{m.gate_get_more()}</Link>,
            })
          : rich(m.gate_renews_import, {
              plans: <Link to="/upgrade">{m.plan_see_plans()}</Link>,
            })}
      </span>
    </Alert>
  );
}
