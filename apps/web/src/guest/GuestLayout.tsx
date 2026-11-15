import { Suspense, useMemo, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { createAccountClient, createBillingClient } from '../api.js';
import { BillingProvider } from '../features/billing/BillingProvider.js';
import { AccountPromptProvider } from '../features/billing/accountPrompt.js';
import { ScreenActionSlotProvider } from '../shell/ScreenActions.js';
import { m } from '../i18n/index.js';
import {
  GuestSignUpDialog,
  type GuestAccountActions,
} from './GuestSignUpDialog.js';
import { IconPlus, IconWand } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/LoadingState';
import { DocumentMark } from '@/components/DocumentMark';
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
  'inline-flex h-9 items-center gap-[6px] rounded-(--radius-md) px-(--space-3) text-sm font-semibold text-(--color-text-muted) no-underline transition-[background-color,color] duration-(--dur-fast) ease-(--ease-out) hover:bg-(--color-surface-3) hover:text-(--color-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-accent) [&_svg]:size-4';

/* On a phone the bar keeps its icons; the words stay for screen readers. */
const BAR_LABEL =
  'max-[40rem]:absolute max-[40rem]:size-px max-[40rem]:overflow-hidden max-[40rem]:[clip:rect(0_0_0_0)]';

/**
 * The frame around the app's own screens for a visitor without an account: the
 * providers those screens need, a header in the wizard's style (the brand, the
 * two ways to start again, and saving), and the account prompt every screen
 * can open. The header sits above the page rather than floating over it, so it
 * never covers the resume. Once the visitor signs up, `AppRoot` renders the full app at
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

  return (
    <BillingProvider
      accountClient={clients.account}
      billingClient={clients.billing}
    >
      <AccountPromptProvider value={promptAccount}>
        <ScreenActionSlotProvider value={actionSlot}>
          <div className="flex h-dvh flex-col bg-ground" data-guest>
            <header className="relative z-10 flex h-19 shrink-0 items-center justify-between gap-4 px-[max(1rem,env(safe-area-inset-left))] sm:px-10 print:hidden">
              <span className="flex min-w-0 items-center gap-[11px]">
                <DocumentMark />
                <span className="truncate font-heading text-(length:--text-lg) leading-(--leading-snug) font-semibold tracking-[-0.015em] max-sm:sr-only">
                  {m.app_name()}
                </span>
              </span>
              <nav
                className="flex items-center gap-1"
                aria-label={m.app_name()}
              >
                <Link className={BAR_LINK} to="/resumes/new">
                  <IconWand />
                  <span className={BAR_LABEL}>{m.nav_tailor()}</span>
                </Link>
                <Link className={BAR_LINK} to="/try">
                  <IconPlus />
                  <span className={BAR_LABEL}>{m.new_resume()}</span>
                </Link>
                <Button className="ms-2 font-semibold" onClick={promptAccount}>
                  {m.guest_save()}
                </Button>
              </nav>
            </header>
            <div className={cn(SHELL_BODY, 'min-h-0 flex-1')}>
              <div className={SCREEN_ACTIONS} ref={setActionSlot} />
              <main
                className={cn(
                  SHELL_MAIN,
                  PAGE_ARRIVAL,
                  /* A docked panel reserves its width and its gutter; a page
                     beside the pinned column reserves its own, and takes the
                     whole width so the document centres in what is left. */
                  'has-[[data-slot=side-panel]]:pe-[calc(var(--side-panel-w)+var(--side-panel-gutter)*2)] has-[[data-slot=side-column]]:max-w-none',
                )}
              >
                <Suspense fallback={<LoadingState />}>
                  <Outlet />
                </Suspense>
              </main>
            </div>
          </div>
          <GuestSignUpDialog
            open={signingUp}
            actions={accountActions}
            onClose={() => setSigningUp(false)}
            onAccount={() => setSigningUp(false)}
          />
        </ScreenActionSlotProvider>
      </AccountPromptProvider>
    </BillingProvider>
  );
}
