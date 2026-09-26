import { useEffect, useRef, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { TemplateLocaleProvider } from '@cvgs/resume-templates';
import { m, useLocale } from '../i18n/index.js';
import { onAuthChange, signOut } from '../auth.js';
import { AuthPage } from '../features/auth/AuthPage.js';
import { AppShell } from '../shell/AppShell.js';
import { Alert, LoadingState } from '../ui/index.js';
import type { AccountClient } from '../api.js';

/** Auth actions the gate needs, injectable so tests avoid Firebase. */
export interface GateAuth {
  onAuthChange: (cb: (signedIn: boolean) => void) => () => void;
  signOut: () => Promise<void>;
}

const realGateAuth: GateAuth = { onAuthChange, signOut };

export interface AppRootProps {
  /** Injectable for tests; defaults to the real Firebase auth helpers. */
  auth?: GateAuth;
  /** Injectable for tests; passed through to the shell. */
  accountClient?: AccountClient;
  /** Injectable for tests; the address the app was loaded at. */
  requestedPath?: string;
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
      <div className="app-loading">
        <Alert tone="danger">
          {m.app_auth_unavailable({ detail: authError })}
        </Alert>
      </div>
    );
  }

  if (signedIn === null) {
    return <LoadingState label={m.common_loading()} />;
  }

  if (!signedIn) return <AuthPage />;

  return (
    <BrowserRouter>
      {/*
        A language switch re-renders this tree in place, from `useLocale` above:
        messages read the locale when called, so every screen speaks the new
        one without losing its state or refetching what it loaded. The résumé
        editor's own words follow through the provider.
      */}
      <TemplateLocaleProvider locale={locale}>
        <AppShell
          accountClient={accountClient}
          signOut={auth.signOut}
          onUnauthorized={() => void auth.signOut()}
          initialDestination={requested.current}
        />
      </TemplateLocaleProvider>
    </BrowserRouter>
  );
}

export default AppRoot;
