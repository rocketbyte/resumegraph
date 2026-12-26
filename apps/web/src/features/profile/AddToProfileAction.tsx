import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { CareerProfileClient } from '../../api.js';
import { useAvailability, useRefreshUsage } from '../billing/billingState.js';
import { m } from '../../i18n/index.js';
import { limitReached } from '../../relativeTime.js';
import { IconArrowRight, IconCheck, IconSparkles } from '@tabler/icons-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Spinner } from '@/components/ui/spinner';

export interface AddToProfileActionProps {
  runId: string;
  client: CareerProfileClient;
}

type State =
  | 'offered'
  | 'adding'
  | 'proposed'
  | 'created'
  | 'quota'
  | 'limited'
  | 'failed';

const TITLE =
  'm-0 flex items-center gap-(--space-2) text-[0.9375rem] font-semibold text-(--color-text)';

const NOTE =
  'm-0 rounded-(--radius-md) px-(--space-3) py-(--space-2) text-[0.8125rem] leading-[1.45]';

/**
 * "Keep this experience on your career profile", as a card in the preview's
 * side column: always in view beside the tailoring it keeps, so it needs no
 * trigger to find, and a secondary button so it never competes with Edit.
 *
 * Offered, never automatic: ingestion is metered on its own allowance and
 * proposes a merge the candidate reviews on the career profile, so nothing here
 * writes the record itself.
 */
export function AddToProfileAction({ runId, client }: AddToProfileActionProps) {
  const [state, setState] = useState<State>('offered');
  const [retryAfterS, setRetryAfterS] = useState<number>();
  const available = useAvailability('source_addition');
  const refreshUsage = useRefreshUsage();
  const spent = available?.allowed === false || state === 'quota';

  async function add() {
    setState('adding');
    try {
      const result = await client.addSource({ run_id: runId });
      if (result.ok) setState('created' in result ? 'created' : 'proposed');
      else if (result.reason === 'rate_limited') {
        setRetryAfterS(result.retryAfterS);
        setState('limited');
      } else setState(result.reason === 'quota_exceeded' ? 'quota' : 'failed');
    } catch {
      setState('failed');
    } finally {
      refreshUsage();
    }
  }

  return (
    <section
      className="flex flex-col gap-(--space-2)"
      aria-label={m.atp_dialog()}
    >
      {state === 'created' ? (
        <>
          <p className={TITLE}>
            <IconCheck size={16} className="text-(--color-success)" />
            {m.atp_created_title()}
          </p>
          <p className="m-0 text-[0.8125rem] leading-[1.5] text-(--color-text-muted)">
            {m.atp_created_text()}
          </p>
          <div className="mt-(--space-1) flex gap-(--space-2)">
            <Link
              className={buttonVariants({ size: 'sm' })}
              to="/global-resume"
            >
              {m.atp_open_profile()}
              <IconArrowRight size={14} />
            </Link>
          </div>
        </>
      ) : state === 'proposed' ? (
        <>
          <p className={TITLE}>
            <IconCheck size={16} className="text-(--color-success)" />
            {m.atp_proposed_title()}
          </p>
          <p className="m-0 text-[0.8125rem] leading-[1.5] text-(--color-text-muted)">
            {m.atp_proposed_text()}
          </p>
          <div className="mt-(--space-1) flex gap-(--space-2)">
            <Link
              className={buttonVariants({ size: 'sm' })}
              to="/global-resume"
            >
              {m.atp_review()}
              <IconArrowRight size={14} />
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className={TITLE}>
            <span
              className="inline-flex size-6 items-center justify-center rounded-(--radius-full) bg-(image:--gradient-ai) text-(--color-on-accent)"
              aria-hidden="true"
            >
              <IconSparkles size={14} />
            </span>
            {m.atp_offer_title()}
          </p>
          <p className="m-0 text-[0.8125rem] leading-[1.5] text-(--color-text-muted)">
            {m.atp_offer_text()}
          </p>
          {spent && (
            <p
              className={cn(
                NOTE,
                'bg-[color-mix(in_oklab,var(--color-warning),transparent_88%)] text-(--color-warning-ink)',
              )}
            >
              {m.atp_spent()}
            </p>
          )}
          {state === 'limited' && (
            <p
              role="alert"
              className={cn(
                NOTE,
                'bg-[color-mix(in_oklab,var(--color-warning),transparent_88%)] text-(--color-warning-ink)',
              )}
            >
              {limitReached('profile', retryAfterS)}
            </p>
          )}
          {state === 'failed' && (
            <p
              className={cn(
                NOTE,
                'bg-(--color-danger-weak) text-(--color-danger-ink)',
              )}
            >
              {m.atp_failed()}
            </p>
          )}
          <div className="mt-(--space-1) flex gap-(--space-2)">
            <Button
              variant="outline"
              size="sm"
              disabled={state === 'adding' || spent}
              onClick={() => void add()}
            >
              {state === 'adding' ? (
                <>
                  <Spinner /> {m.atp_working()}
                </>
              ) : (
                m.atp_confirm()
              )}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
