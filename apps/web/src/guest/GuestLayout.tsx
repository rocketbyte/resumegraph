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
import { IconPlus, IconWand } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/LoadingState';
import { BrandMark } from '@/components/BrandMark';
import {
  PAGE_ARRIVAL,
  SCREEN_ACTIONS,
  SHELL_BODY,
  SHELL_MAIN,
} from '@/shell/shellStyles';
import { cn } from '@/lib/utils';

export interface GuestLayoutProps {
  /** Injectable for tests. */
  accountActions?: GuestAccountActions;
}

const BAR_LINK =
  'inline-flex h-[1.875rem] items-center gap-[6px] rounded-(--radius-full) px-(--space-3) text-[0.8125rem] font-medium text-(--color-text-muted) no-underline transition-[background-color,color] duration-(--dur-fast) ease-(--ease-out) hover:bg-(--color-surface-3) hover:text-(--color-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-accent) [&_svg]:size-[14px]';

/* On a phone the bar keeps its icons; the words stay for screen readers. */
const BAR_LABEL =
  'max-[40rem]:absolute max-[40rem]:size-px max-[40rem]:overflow-hidden max-[40rem]:[clip:rect(0_0_0_0)]';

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
            {/* The header's colours: the brand blue and white in both themes;
                dark mode's lighter accent read as another brand on a full bar. */}
            <div
              className="flex h-dvh flex-col bg-ground [--guest-head-bg:var(--color-accent)] [--guest-head-h:4.5rem] [--guest-head-ink:#fff] dark:[--guest-head-bg:var(--blue-700)]"
              data-guest
            >
              <div className={cn(SHELL_BODY, 'min-h-0 flex-1')}>
                <div className={SCREEN_ACTIONS} ref={setActionSlot} />
                <main
                  className={cn(
                    SHELL_MAIN,
                    PAGE_ARRIVAL,
                    'has-[[data-slot=side-panel]]:pe-[calc(var(--side-panel-w)+var(--side-panel-gutter)*2)] has-[[data-slot=side-column]]:pe-[calc(var(--side-panel-w)+var(--side-panel-gutter)*2)] has-[>.section>[data-slot=preview-head]]:pt-0',
                  )}
                >
                  <Suspense fallback={<LoadingState />}>
                    <Outlet />
                  </Suspense>
                </main>
              </div>
            </div>
            <nav
              className="fixed bottom-(--space-4) left-(--space-4) z-45 flex items-center gap-[2px] rounded-(--radius-full) bg-(--panel-glass-bg) p-[3px] shadow-[inset_0_0_0_1px_var(--color-border),var(--shadow-sm),var(--shadow-md)] [backdrop-filter:var(--panel-blur)] motion-safe:animate-guest-fade max-[40rem]:left-1/2 max-[40rem]:-translate-x-1/2 print:hidden"
              aria-label={m.app_name()}
            >
              <Link className={BAR_LINK} to="/resumes/new">
                <IconWand size={16} />
                <span className={BAR_LABEL}>{m.nav_tailor()}</span>
              </Link>
              <Link className={BAR_LINK} to="/try">
                <IconPlus size={16} />
                <span className={BAR_LABEL}>{m.new_resume()}</span>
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
    <div className="flex items-center gap-(--space-3) text-(--guest-head-ink) print:hidden">
      <span className="grid size-9 place-items-center rounded-lg bg-(--guest-head-ink) [&_svg]:size-6">
        <BrandMark tone="light" />
      </span>
      <strong className="text-[1rem] font-bold tracking-[-0.02em] whitespace-nowrap max-[40rem]:hidden">
        {m.app_name()}
      </strong>
    </div>
  );
}
