import { lazy, Suspense, useEffect, useReducer, useRef, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { TemplateLocaleProvider } from '@resumekit/react';
import { m, useLocale } from '../i18n/index.js';
import { onAuthChange, signOut } from '../auth.js';
import {
  currentUserIsGuest,
  isGuestEntry,
  isGuestPage,
  onGuestChange,
} from '../guest/session.js';
import { LaunchScreen } from '../guest/LaunchScreen.js';
import { AuthPage } from '../features/auth/AuthPage.js';
import { inviteCodeOf } from '../features/referral/inviteCode.js';
import { AppShell } from '../shell/AppShell.js';
import type { AccountClient } from '../api.js';
import { Alert } from '@/components/ui/alert';
import { LoadingState } from '@/components/LoadingState';

/** Auth actions the gate needs, injectable so tests avoid Firebase. */
export interface GateAuth {
  onAuthChange: (cb: (signedIn: boolean) => void) => () => void;
  signOut: () => Promise<void>;
  /** Whether the signed-in user is a guest (#117). Absent: nobody is. */
  isGuest?: () => boolean;
  /** Fires when a guest signs up, so the full app takes over (#117). */
  onGuestChange?: (cb: (guest: boolean) => void) => () => void;
}

const realGateAuth: GateAuth = {
  onAuthChange,
  signOut,
  isGuest: currentUserIsGuest,
  onGuestChange,
};

/** Visitors may start without an account (#117). Off until the rollout. */
const GUEST_MODE = import.meta.env.VITE_GUEST_MODE === '1';

/* Guest pages are their own chunk: an account never downloads them. */
const GuestApp = lazy(() => import('../guest/GuestApp.js'));
/* A referral invite seen signed out (#160): its own chunk too. */
const PublicInvite = lazy(() => import('../features/referral/PublicInvite.js'));

export interface AppRootProps {
  /** Injectable for tests; defaults to the real Firebase auth helpers. */
  auth?: GateAuth;
  /** Injectable for tests; passed through to the shell. */
  accountClient?: AccountClient;
  /** Injectable for tests; the address the app was loaded at. */
  requestedPath?: string;
  /** Injectable for tests; whether visitors may start without an account. */
  guestMode?: boolean;
}

/**
 * Where an account lands from a landing-page start: tailoring for `/try/tailor`,
 * else the app's own "start a new resume", with any chosen template.
 */
function startAddress(path: string): string {
  const url = new URL(path, 'https://app.invalid');
  if (url.pathname === '/try/tailor') return '/resumes/new';
  url.searchParams.set('start', '1');
  return `/resumes?${url.searchParams}`;
}

/** The path + query the browser was pointed at, as one string. */
function currentPath(): string {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname + window.location.search;
}

/**
 * Top-level gate: shows a resolving state until auth is known, the entry page
 * when signed out, and the app shell when signed in. A 401 in the shell signs
 * the user out, which flips this back to the entry page.
 */
export function AppRoot({
  auth = realGateAuth,
  accountClient,
  requestedPath,
  guestMode = GUEST_MODE,
}: AppRootProps) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const locale = useLocale();

  /*
   * Where the visitor was going, captured before authentication resolves (#26).
   *
   * This is the only place the information still exists: the router mounts only
   * after sign-in, and by then the gate has re-rendered several times. A ref
   * initializer reads it exactly once — re-reading `window.location` later would
   * pick up wherever the user has since navigated and send them back to it.
   *
   * A marketing visitor lands on `/plans?plan=pro`; this is what makes them
   * arrive there rather than on the default section, whether they sign in on
   * arrival or were already signed in on this origin.
   */
  const requested = useRef(requestedPath ?? currentPath());

  const [, rerender] = useReducer((n: number) => n + 1, 0);
  /* Set once the guest pages have been shown: an account made from there opens
     the app where the visitor already is, not where the visit began. */
  const servedGuest = useRef(false);
  /* A visitor on an invite link who chose to sign up or sign in. */
  const [toSignIn, setToSignIn] = useState(false);
  useEffect(() => auth.onGuestChange?.(rerender), [auth]);

  useEffect(() => {
    // `onAuthChange` initializes Firebase, which throws synchronously on bad
    // config (e.g. a missing API key). Degrade to a readable error instead of
    // white-screening the whole app.
    try {
      return auth.onAuthChange(setSignedIn);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : m.app_auth_unavailable_short(),
      );
      return undefined;
    }
  }, [auth]);

  if (authError) {
    return (
      <div className="min-h-[100vh] flex flex-col items-center justify-center">
        <Alert variant="destructive">
          {m.app_auth_unavailable({ detail: authError })}
        </Alert>
      </div>
    );
  }

  // A landing-page start, whether or not guests are served: with guest mode
  // off it still leads to the app's own start once signed in, never to `/try`.
  const fromLanding = isGuestEntry(requested.current);
  const entering = guestMode && fromLanding;

  if (signedIn === null) {
    // From a landing-page button, the launch screen shows from the first frame.
    return entering ? (
      <LaunchScreen />
    ) : (
      <LoadingState label={m.common_loading()} />
    );
  }

  /*
   * Guests (#117): a visitor entering at `/try`, or a guest returning to one of
   * the guest pages, gets those standalone pages — and only those. A guest at
   * any other address gets sign-in, never the app's shell. Read from the
   * current user on every render, so a guest who signs up gets the app at once
   * — `onGuestChange` re-renders on the link.
   */
  const guest = signedIn === true && auth.isGuest?.() === true;
  if ((!signedIn && entering) || (guest && isGuestPage(requested.current))) {
    servedGuest.current = true;
    return (
      <BrowserRouter>
        <TemplateLocaleProvider locale={locale}>
          <Suspense fallback={<LaunchScreen />}>
            <GuestApp />
          </Suspense>
        </TemplateLocaleProvider>
      </BrowserRouter>
    );
  }

  /*
   * An invite link signed out (#160) shows the invite first: who shared it and
   * the discount. Continuing opens sign-in; the destination is still the
   * invite, so the account lands back on it to apply the code.
   */
  const inviteCode = inviteCodeOf(requested.current);
  if ((!signedIn || guest) && inviteCode && !toSignIn) {
    return (
      <Suspense fallback={<LoadingState label={m.common_loading()} />}>
        <PublicInvite code={inviteCode} onContinue={() => setToSignIn(true)} />
      </Suspense>
    );
  }

  if (!signedIn || guest) return <AuthPage />;

  // An account following a landing-page start goes to the app's own start.
  const destination = servedGuest.current
    ? undefined
    : fromLanding
      ? startAddress(requested.current)
      : requested.current;

  return (
    <BrowserRouter>
      {/*
        A language switch re-renders this tree in place, from `useLocale` above:
        messages read the locale when called, so every screen speaks the new
        one without losing its state or refetching what it loaded. The resume
        editor's own words follow through the provider.
      */}
      <TemplateLocaleProvider locale={locale}>
        <AppShell
          accountClient={accountClient}
          signOut={auth.signOut}
          onUnauthorized={() => void auth.signOut()}
          initialDestination={destination}
        />
      </TemplateLocaleProvider>
    </BrowserRouter>
  );
}

export default AppRoot;
