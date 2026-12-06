import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { IconArrowRight, IconCircleCheck } from '@tabler/icons-react';
import type { ReferralOverview, ReferralPreview } from '@resumegraph/core';
import { m } from '../i18n/index.js';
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
import {
  forgetInvite,
  rememberedInvite,
  rememberSeenCode,
} from '../features/referral/inviteCode.js';

type State =
  | { status: 'loading' }
  | { status: 'failed' }
  | {
      status: 'ready';
      preview: ReferralPreview | null;
      overview: ReferralOverview;
    };

/** Where an applied code leads: the plans, priced with the discount. */
const PLANS = '/upgrade';

const claimErrorText = (err: unknown): string =>
  err instanceof ReferralClaimError
    ? claimRefusalText(err.code)
    : err instanceof TooManyAttemptsError
      ? m.ref_err_too_many()
      : m.ref_err_failed();

/**
 * `/invite/:code` signed in (#160): who shared the invite and the discount per
 * plan.
 *
 * An account that arrives here from the signed-out invite — it chose to sign up
 * or sign in from it (`rememberInvite`) — has the code applied without being
 * asked again and lands on the plans with the discount on them. Anyone else who
 * simply opens a link while signed in applies it with "Apply code", which leads
 * to the same plans: opening a link alone never binds an account to a referrer.
 */
export function ReferralInvite({
  client: injected,
}: {
  client?: ReferralClient;
}) {
  const { code = '' } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [client] = useState(() => injected ?? createReferralClient());
  const [state, setState] = useState<State>({ status: 'loading' });
  const [autoError, setAutoError] = useState<string | null>(null);
  /* Once per visit, however often the effect runs. */
  const autoTried = useRef(false);
  const claiming = useRef(false);

  const load = useCallback(() => {
    Promise.all([client.preview(code), client.overview()])
      .then(async ([preview, overview]) => {
        if (preview?.live) rememberSeenCode(preview.code);
        const auto =
          !autoTried.current &&
          preview?.live === true &&
          overview.can_claim &&
          rememberedInvite(code);
        if (!auto) {
          // A second load while the code is being applied: the plans are next.
          if (claiming.current) return;
          setState({ status: 'ready', preview, overview });
          return;
        }
        autoTried.current = true;
        forgetInvite();
        claiming.current = true;
        try {
          await client.claim(code);
          navigate(PLANS, { replace: true });
        } catch (err) {
          setAutoError(claimErrorText(err));
          setState({ status: 'ready', preview, overview });
        } finally {
          claiming.current = false;
        }
      })
      .catch(() => setState({ status: 'failed' }));
  }, [client, code, navigate]);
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
                initialError={autoError}
                onApplied={() => navigate(PLANS)}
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
  initialError,
  onApplied,
}: {
  client: ReferralClient;
  code: string;
  overview: ReferralOverview;
  live: boolean;
  initialError: string | null;
  onApplied: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  // The caller already has a discount: say so, and point at the plans.
  if (overview.invited) {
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
          {m.ref_invite_active_text()}
        </p>
        <Link to={PLANS} className={buttonVariants()}>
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
      setError(claimErrorText(err));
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
