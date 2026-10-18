import { Suspense, useMemo, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { createAccountClient, createBillingClient } from '../api.js';
import { BillingProvider } from '../features/billing/BillingProvider.js';
import { AccountPromptProvider } from '../features/billing/accountPrompt.js';
import { ScreenActionSlotProvider } from '../shell/ScreenActions.js';
import { HeaderLeadProvider } from '../routes/headerLead.js';
import { m } from '../i18n/index.js';
import {
  GuestSignUpDialog,
  type GuestAccountActions,
} from './GuestSignUpDialog.js';
import './guest.css';
import { IconPlus, IconWand } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/LoadingState';
import { BrandMark } from '@/components/BrandMark';

export interface GuestLayoutProps {
  /** Injectable for tests. */
  accountActions?: GuestAccountActions;
}

/**
 * The frame around the app's own screens for a visitor without an account: the
 * providers those screens need, a slim bar, and the account prompt every
 * screen can open. Once the visitor signs up, `AppRoot` renders the full app at
 * the same address — the page they were on simply gains the app around it.
 */
export function GuestLayout({ accountActions }: GuestLayoutProps) {
  const clients = useMemo(
    () => ({ account: createAccountClient(), billing: createBillingClient() }),
    [],
  );
  const [actionSlot, setActionSlot] = useState<HTMLDivElement | null>(null);
  const [signingUp, setSigningUp] = useState(false);
  const promptAccount = useMemo(() => () => setSigningUp(true), []);
  const brand = useMemo(() => <GuestBrand />, []);

  return (
    <BillingProvider
      accountClient={clients.account}
      billingClient={clients.billing}
    >
      <AccountPromptProvider value={promptAccount}>
        <ScreenActionSlotProvider value={actionSlot}>
          <HeaderLeadProvider value={brand}>
            <div className="guest-frame" data-guest>
              <div className="guest-frame__body shell__body">
                <div className="shell__screen-actions" ref={setActionSlot} />
                <main className="shell__main guest-frame__page">
                  <Suspense fallback={<LoadingState />}>
                    <Outlet />
                  </Suspense>
                </main>
              </div>
            </div>
            <nav className="guest-frame__bar" aria-label={m.app_name()}>
              <Link className="guest-frame__link" to="/resumes/new">
                <IconWand size={16} />
                <span>{m.nav_tailor()}</span>
              </Link>
              <Link className="guest-frame__link" to="/try">
                <IconPlus size={16} />
                <span>{m.new_resume()}</span>
              </Link>
              <Button size="sm" onClick={promptAccount}>
                {m.guest_save()}
              </Button>
            </nav>
            <GuestSignUpDialog
              open={signingUp}
              actions={accountActions}
              onClose={() => setSigningUp(false)}
              onAccount={() => setSigningUp(false)}
            />
          </HeaderLeadProvider>
        </ScreenActionSlotProvider>
      </AccountPromptProvider>
    </BillingProvider>
  );
}

/** The brand, set at the start of a screen's own header where it has one. */
function GuestBrand() {
  return (
    <div className="guest-frame__lockup">
      <span className="guest-frame__lockup-mark">
        <BrandMark tone="light" />
      </span>
      <strong className="guest-frame__lockup-name">{m.app_name()}</strong>
    </div>
  );
}
