import { useEffect, useState } from 'react';
import { IconArrowRight } from '@tabler/icons-react';
import type { ReferralPreview } from '@resumegraph/core';
import { m, useLocale } from '../../i18n/index.js';
import {
  createReferralClient,
  type ReferralClient,
} from '../../api/referral.js';
import { landingUrl } from '../auth/landingUrl.js';
import { BrandMark } from '@/components/BrandMark';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/LoadingState';
import { themeController } from '@/lib/theme';
import { InviteCard, InviteNotice } from './InviteCard.js';
import { rememberInvite, rememberSeenCode } from './inviteCode.js';

type State =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; preview: ReferralPreview | null };

/**
 * `/invite/:code` signed out (#160): who invited the visitor and the discount
 * they would get, before any account exists. Light, like the sign-in page it
 * leads to; signing up brings the visitor back to the same address inside the
 * app, where the code is applied without asking again and the plans open with
 * the discount on them.
 */
export function PublicInvite({
  code,
  onContinue,
  client: injected,
}: {
  code: string;
  /** Opens sign-up / sign-in; the gate keeps `/invite/{code}` as the destination. */
  onContinue: () => void;
  client?: ReferralClient;
}) {
  const locale = useLocale();
  const [client] = useState(() => injected ?? createReferralClient());
  const [state, setState] = useState<State>({ status: 'loading' });
  useEffect(() => themeController.pin('light'), []);

  useEffect(() => {
    client
      .preview(code)
      .then((preview) => {
        if (preview?.live) rememberSeenCode(preview.code);
        setState({ status: 'ready', preview });
      })
      .catch(() => setState({ status: 'failed' }));
  }, [client, code]);

  /* Choosing to continue from a live invite is the choice to use it. */
  const live = state.status === 'ready' && state.preview?.live === true;
  const proceed = () => {
    if (live) rememberInvite(code);
    onContinue();
  };
  const continueButtons = (
    <>
      <Button size="lg" onClick={proceed}>
        {m.ref_invite_signup()}
        <IconArrowRight />
      </Button>
      <Button variant="ghost" onClick={proceed}>
        {m.ref_invite_signin()}
      </Button>
    </>
  );

  return (
    <main className="min-h-dvh bg-[linear-gradient(100deg,#e9f1fd_0%,#eceefd_100%)] px-(--space-5) py-(--space-6) text-(--color-text)">
      <a
        className="mx-auto mb-(--space-6) flex w-fit items-center gap-(--space-2) no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-focus-ring)"
        href={landingUrl(locale)}
      >
        <span className="grid size-8 flex-none place-items-center [&_svg]:size-full">
          <BrandMark />
        </span>
        <strong className="font-heading font-bold tracking-(--tracking-snug) text-(--color-brand-ink)">
          Resume Graph
        </strong>
      </a>
      <div className="motion-safe:animate-auth-rise">
        {state.status === 'loading' && <LoadingState />}
        {state.status === 'failed' && (
          <InviteNotice
            title={m.ref_invite_load_failed()}
            text={m.ref_invite_unknown_text()}
          >
            {continueButtons}
          </InviteNotice>
        )}
        {state.status === 'ready' &&
          (state.preview ? (
            <InviteCard preview={state.preview}>
              {continueButtons}
              {state.preview.live && (
                <p className="m-0 text-center text-(length:--text-xs) text-(--color-accent-ink-soft)">
                  {m.ref_invite_signup_note()}
                </p>
              )}
            </InviteCard>
          ) : (
            <InviteNotice
              title={m.ref_invite_unknown_title()}
              text={m.ref_invite_unknown_text()}
            >
              {continueButtons}
            </InviteNotice>
          ))}
      </div>
    </main>
  );
}

export default PublicInvite;
