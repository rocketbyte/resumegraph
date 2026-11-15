import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { IconArrowRight, IconCircleCheck } from '@tabler/icons-react';
import type { ReferralOverview, ReferralPreview } from '@resumegraph/core';
import { formatDate, m } from '../i18n/index.js';
import {
  createReferralClient,
  ReferralClaimError,
  type ReferralClient,
} from '../api/referral.js';
import { TooManyAttemptsError } from '../api/http.js';
import { Button, buttonVariants } from '@/components/ui/button';
import { LoadingState } from '@/components/LoadingState';
import { PAGE } from '@/components/page';
import { InviteCard, InviteNotice } from '../features/referral/InviteCard.js';
import { claimRefusalText } from '../features/referral/claimRefusal.js';

type State =
  | { status: 'loading' }
  | { status: 'failed' }
  | {
      status: 'ready';
      preview: ReferralPreview | null;
      overview: ReferralOverview;
    };

/**
 * `/invite/:code` signed in (#160): the invite — who shared it and the
 * discount per plan — and "Apply code" for an account that can still use one.
 * Nothing is applied by opening the link; a signed-out visitor sees the same
 * card (`PublicInvite`) and comes back here after signing up.
 */
export function ReferralInvite({
  client: injected,
}: {
  client?: ReferralClient;
}) {
  const { code = '' } = useParams<{ code: string }>();
  const [client] = useState(() => injected ?? createReferralClient());
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(() => {
    Promise.all([client.preview(code), client.overview()])
      .then(([preview, overview]) =>
        setState({ status: 'ready', preview, overview }),
      )
      .catch(() => setState({ status: 'failed' }));
  }, [client, code]);
  useEffect(load, [load]);

  return (
    <div data-slot="page" className={PAGE}>
      <div className="mt-(--space-6) max-[700px]:mt-(--space-3)">
        {state.status === 'loading' && <LoadingState />}
        {state.status === 'failed' && (
          <InviteNotice
            title={m.ref_invite_load_failed()}
            text={m.ref_err_failed()}
          >
            <Button variant="outline" onClick={load}>
              {m.ref_try_again()}
            </Button>
          </InviteNotice>
        )}
        {state.status === 'ready' &&
          (state.preview ? (
            <InviteCard preview={state.preview}>
              <Actions
                client={client}
                code={code}
                overview={state.overview}
                live={state.preview.live}
                onApplied={load}
              />
            </InviteCard>
          ) : (
            <InviteNotice
              title={m.ref_invite_unknown_title()}
              text={m.ref_invite_unknown_text()}
            >
              <ToReferral />
            </InviteNotice>
          ))}
      </div>
    </div>
  );
}

function Actions({
  client,
  code,
  overview,
  live,
  onApplied,
}: {
  client: ReferralClient;
  code: string;
  overview: ReferralOverview;
  live: boolean;
  onApplied: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The caller already has a discount: say what it is, and point at plans.
  const invited = overview.invited;
  if (invited) {
    const date = (iso: string) => formatDate(iso, { dateStyle: 'long' });
    return (
      <>
        <p
          role="status"
          className="m-0 flex items-center gap-(--space-2) text-(length:--text-sm) font-semibold text-(--color-accent-ink)"
        >
          <IconCircleCheck className="size-5" stroke={1.75} />
          {m.ref_invite_active_title()}
        </p>
        <p className="m-0 max-w-[44ch] text-center text-(length:--text-sm) text-pretty text-(--color-accent-ink-soft)">
          {invited.tier === 'full'
            ? m.ref_invite_active_full({
                full: date(invited.until),
                ends: date(invited.ends),
              })
            : m.ref_invite_active_half({ ends: date(invited.ends) })}
        </p>
        <Link to="/upgrade" className={buttonVariants()}>
          {m.ref_see_plans()}
          <IconArrowRight />
        </Link>
      </>
    );
  }

  if (!live) return <ToReferral />;

  if (!overview.can_claim) {
    return (
      <>
        <p className="m-0 max-w-[44ch] text-center text-(length:--text-sm) text-pretty text-(--color-accent-ink-soft)">
          {m.ref_invite_not_eligible()}
        </p>
        <ToReferral />
      </>
    );
  }

  async function apply() {
    setBusy(true);
    setError(null);
    try {
      await client.claim(code);
      onApplied();
    } catch (err) {
      setError(
        err instanceof ReferralClaimError
          ? claimRefusalText(err.code)
          : err instanceof TooManyAttemptsError
            ? m.ref_err_too_many()
            : m.ref_err_failed(),
      );
      setBusy(false);
    }
  }

  return (
    <>
      <Button size="lg" loading={busy} onClick={() => void apply()}>
        {m.ref_invite_apply()}
        <IconArrowRight />
      </Button>
      {error && (
        <p
          role="alert"
          className="m-0 text-center text-(length:--text-sm) text-(--color-danger)"
        >
          {error}
        </p>
      )}
    </>
  );
}

function ToReferral() {
  return (
    <Link to="/referral" className={buttonVariants({ variant: 'outline' })}>
      {m.ref_invite_to_referral()}
    </Link>
  );
}
