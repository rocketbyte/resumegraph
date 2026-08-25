import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import {
  UnauthorizedError,
  type CheckoutItem,
  type PurchaseView,
  type UpdateProfileRequest,
  type UsageView,
  type UserProfile,
} from '@cvgs/core';
import {
  createAccountClient,
  createBillingClient,
  type AccountClient,
  type BillingClient,
  type CoverLetterClient,
  type ResumeClient,
} from '../api.js';
import { currentUserEmail } from '../auth.js';
import { Icon, LoadingState, cx } from '../ui/index.js';
import { ScreenActionSlotProvider } from './ScreenActions.js';
import { DrawerToggle, RailToggle } from './ShellControls.js';
import { Sidebar } from './Sidebar.js';
import { SidebarCollapseProvider } from './SidebarCollapse.js';
import { Resumes } from '../routes/Resumes.js';
import { TailorWorkspace } from '../features/tailor/TailorWorkspace.js';
import { Preferences } from '../routes/Preferences.js';
import { CoverLetters } from '../routes/CoverLetters.js';
import { BillingReturn } from '../routes/BillingReturn.js';
import { Plans } from '../routes/Plans.js';
import { Checkout } from '../routes/Checkout.js';
import { Upgrade } from '../routes/Upgrade.js';
import { checkoutPath } from '../features/plans/checkoutPath.js';
import './shell.css';

/*
 * The two routes that render a resume as a DOCUMENT are code-split.
 *
 * Both pull in the template registry and Craft.js, which is the single largest
 * dependency in the app and is needed on exactly these two screens. Loading it
 * eagerly made every other route — and every test that mounts this shell — pay
 * for an editor it never opens.
 */
const SavedResume = lazy(() =>
  import('../routes/SavedResume.js').then((m) => ({ default: m.SavedResume })),
);
const EditResume = lazy(() =>
  import('../routes/EditResume.js').then((m) => ({ default: m.EditResume })),
);
// Same reasoning: it mounts the same editor, so every other route would pay for
// it too.
const GlobalResume = lazy(() =>
  import('../routes/GlobalResume.js').then((m) => ({
    default: m.GlobalResume,
  })),
);

export interface AppShellProps {
  /** Injectable for tests; defaults to the real fetch-backed account client. */
  accountClient?: AccountClient;
  /** Injectable for tests; the Documents list and its nav count. */
  resumeClient?: ResumeClient;
  /** Injectable for tests; supplies the Cover letters nav count. */
  coverClient?: CoverLetterClient;
  /** Injectable for tests; checkout, confirm, cancel and purchase history (#25). */
  billingClient?: BillingClient;
  /** Called when an owner-scoped request returns 401 (session expired). */
  onUnauthorized?: () => void;
  /** Injectable sign-out for the account menu / preferences (defaults to real). */
  signOut?: () => Promise<void>;
  /** Injectable for tests; the local session's email, used when the profile has none. */
  sessionEmail?: () => string | undefined;
  /**
   * Where the user was heading when the app loaded, captured by the auth gate
   * before authentication resolved (#26).
   *
   * The router does not exist while signed out, so it cannot remember this
   * itself. Applied once on mount: when the URL survived sign-in — which it does
   * with a popup flow — this is already where the router is and the navigation
   * is a no-op. It stops being a no-op the day sign-in leaves the page.
   */
  initialDestination?: string;
}

/** `/resumes/:id/design` → `/resumes/:id/editor`, preserving any query. */
function RedirectToEditor() {
  const { id } = useParams<{ id: string }>();
  const { search } = useLocation();
  return <Navigate to={`/resumes/${id}/editor${search}`} replace />;
}

/** Shown while a code-split route module loads. */
function RouteFallback() {
  return <LoadingState />;
}

/** Authenticated layout: top bar + sidebar + routed section outlet. */
export function AppShell({
  accountClient,
  resumeClient,
  coverClient,
  billingClient,
  onUnauthorized,
  signOut,
  sessionEmail = currentUserEmail,
  initialDestination,
}: AppShellProps) {
  const client = useMemo(
    () => accountClient ?? createAccountClient(),
    [accountClient],
  );
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [usage, setUsage] = useState<UsageView | null>(null);
  const [usageError, setUsageError] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  /*
   * The node a screen's own actions are portalled into. State rather than a
   * ref, because a portal target has to make React re-render once the node
   * exists — a ref would still be null on the pass that mounts the screen.
   */
  const [actionSlot, setActionSlot] = useState<HTMLDivElement | null>(null);

  const on401 = useCallback(
    (err: unknown) => {
      if (err instanceof UnauthorizedError) onUnauthorized?.();
      return err instanceof UnauthorizedError;
    },
    [onUnauthorized],
  );

  const loadUsage = useCallback(async () => {
    setUsageError(false);
    try {
      setUsage(await client.getUsage());
    } catch (err) {
      if (!on401(err)) setUsageError(true);
    }
  }, [client, on401]);

  useEffect(() => {
    let alive = true;
    client
      .getMe()
      /*
       * The stored profile wins; the local session fills the gap for accounts
       * created before the email was captured, and for dev-auth, where the API
       * never sees a token at all. Without it the shell shows "Your account".
       */
      .then(
        (p) =>
          alive && setProfile(p.email ? p : { ...p, email: sessionEmail() }),
      )
      .catch(on401);
    void loadUsage();
    return () => {
      alive = false;
    };
  }, [client, loadUsage, on401, sessionEmail]);

  /*
   * The shell owns the profile, so a save has to land here — otherwise the
   * sidebar keeps showing the old name until a reload.
   */
  const saveProfile = useCallback(
    async (input: UpdateProfileRequest) => {
      const updated = await client.updateMe(input);
      setProfile(updated);
      return updated;
    },
    [client],
  );

  /*
   * Payments (#25). The shell owns `usage`, so every billing action has to land
   * here — the plan card, the sidebar's plan chip, and the quota bar all read it,
   * and a purchase that only updated the settings screen would leave the rest of
   * the app showing what the account used to be.
   */
  const billing = useMemo(
    () => billingClient ?? createBillingClient(),
    [billingClient],
  );
  const [purchases, setPurchases] = useState<PurchaseView[]>([]);

  const loadPurchases = useCallback(() => {
    billing
      .listPurchases()
      .then(setPurchases)
      // History is supporting detail: failing to load it must not take down the
      // account screen, where the plan card is the thing that matters.
      .catch(() => undefined);
  }, [billing]);

  useEffect(() => loadPurchases(), [loadPurchases]);

  /*
   * Both completion routes, handed to the checkout page: the reference is what
   * the in-page payment completes against, and `approval_url` is the
   * provider-site fallback the page keeps available.
   *
   * No surface starts a checkout to merely follow a redirect any more — /plans
   * navigates here instead, so the amount is on screen before anything is
   * charged.
   */
  const beginCheckout = useCallback(
    (item: CheckoutItem) => billing.checkout(item),
    [billing],
  );

  const confirmCheckout = useCallback(
    async (reference: string) => {
      const { applied, usage: fresh } = await billing.confirm(reference);
      setUsage(fresh);
      loadPurchases();
      return applied;
    },
    [billing, loadPurchases],
  );

  const cancelSubscription = useCallback(async () => {
    setUsage((await billing.cancel()).usage);
  }, [billing]);

  /*
   * Deliver the user to where they were going before they had to sign in.
   *
   * Applied ONCE, guarded by a ref: `onAuthChange` can re-report, and re-running
   * this would drag someone back to /plans after they had already left it.
   */
  /*
   * The scrollport is the content card, not the window (see `.shell__body`),
   * and a scroll position on a persistent element survives a route change: the
   * browser resets nothing, because as far as it is concerned nothing was
   * navigated. Opening a résumé from halfway down the library would land you
   * halfway down the résumé.
   *
   * Only when the PATH changes. A query-string change is the same screen
   * filtering or paginating itself, and yanking someone to the top for that is
   * a different bug.
   */
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bodyRef.current?.scrollTo?.({ top: 0 });
  }, [location.pathname]);

  const destinationApplied = useRef(false);
  useEffect(() => {
    if (destinationApplied.current) return;
    destinationApplied.current = true;
    if (!initialDestination) return;
    if (initialDestination === location.pathname + location.search) return;
    navigate(initialDestination, { replace: true });
    // Mount-only by design; `location` is read for the comparison, not tracked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDestination]);

  /*
   * Plan selection is a SECTION, not a modal.
   *
   * #26 made it a modal route rendered over whatever was behind it, with a
   * `background` location so closing returned there, and an effect that started
   * a checkout when the address named a plan. All three are gone: the page where
   * money is decided is a place you go, and a URL must not be able to redirect
   * somebody to a payment provider. The address selects; `Plans` reads it and
   * the buyer presses the button.
   */

  /*
   * No nav counts, and so no fetch for them.
   *
   * The shell used to list every run and every cover letter on mount, purely to
   * put a number beside two nav rows — two owner-scoped round trips on every
   * page load, including pages that need neither. A count nobody asked for is
   * not worth a request, and the sections themselves load their own data when
   * you actually open them.
   */

  /*
   * The collapse flag is held by the provider, not by this component, and the
   * whole shell below is passed to it as `children` — the same element objects
   * across the provider's own re-renders, which React bails out on. Toggling
   * the sidebar therefore re-renders the sidebar and the toggle, and NOTHING
   * that is routed. See `SidebarCollapse.tsx`.
   */
  /*
   * The upgrade page and the checkout that follows it are rendered OUTSIDE the
   * shell, before it — they are a decision and its completion, not workspaces,
   * and the rail beside them is a column of invitations to go and do something
   * else instead. Keeping checkout inside the rail made the two consecutive
   * steps of one purchase look like two unrelated screens.
   *
   * Returned here rather than added to the `<Routes>` below because everything
   * below is already inside the rail's layout; a route there could hide the
   * chrome only by fighting it. Every hook this component owns has already run
   * at this point, so the early return costs no rule of hooks.
   *
   * Both hand `navigate(-1)` down as the way out: the step before checkout is
   * usually /upgrade, but it is a paywall or a pasted link often enough that a
   * fixed destination would strand those readers.
   */
  if (location.pathname === '/upgrade') {
    return (
      <Upgrade
        usage={usage}
        onStart={(item) => navigate(checkoutPath(item))}
        onBack={() => navigate(-1)}
      />
    );
  }

  if (location.pathname === '/checkout') {
    return (
      <Checkout
        onStartCheckout={beginCheckout}
        onConfirm={confirmCheckout}
        onBack={() => navigate(-1)}
      />
    );
  }

  return (
    <SidebarCollapseProvider>
      <div className="shell">
        {/*
        The sidebar owns the full viewport height, the brand, the primary
        action, search, and the account menu. There is no top bar: a band of
        chrome on every screen cost the workspace its height everywhere,
        including the editor, and nothing it carried needed a band.
      */}
        <div className={cx('shell__aside', drawerOpen && 'shell__aside--open')}>
          <div className="shell__brand">
            <span className="shell__brand-mark" aria-hidden="true">
              <Icon name="description" size={20} />
            </span>
            <strong className="shell__brand-name">Resume Graph</strong>
          </div>
          <Sidebar
            usage={usage}
            profile={profile}
            open={drawerOpen}
            onNavigate={() => setDrawerOpen(false)}
            email={profile?.email}
            signOut={signOut}
          />
        </div>
        {/* Outside the rail, on the seam — see `.shell__rail-toggle`. */}
        <RailToggle />
        <ScreenActionSlotProvider value={actionSlot}>
          <div className="shell__body" ref={bodyRef}>
            {/* Narrow viewports only; the rail toggle covers the wide case. */}
            <DrawerToggle
              open={drawerOpen}
              onToggle={() => setDrawerOpen((o) => !o)}
            />
            {/*
              A screen's own actions — save and export in the editor — float
              over the content rather than reserving a row of it. Empty on every
              screen that has none, and then it is not there at all.
            */}
            <div className="shell__screen-actions" ref={setActionSlot} />
            <main className="shell__main">
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Documents is the landing section — there is no separate
                  dashboard, and /resumes stays the canonical path for it. */}
                  <Route
                    path="/"
                    element={<Navigate to="/resumes" replace />}
                  />
                  <Route
                    path="/resumes"
                    element={<Resumes client={resumeClient} />}
                  />
                  {/* The career record — the source every document is made from
                  (#40). Its own address, above Documents in the nav. */}
                  <Route path="/global-resume" element={<GlobalResume />} />
                  <Route path="/resumes/new" element={<TailorWorkspace />} />
                  {/*
                An interview that was never finished, picked up again. Its own
                path rather than a query flag, so it is linkable and so the
                saved-resume page keeps meaning "a finished document".
              */}
                  <Route
                    path="/resumes/:id/interview"
                    element={<TailorWorkspace />}
                  />
                  <Route path="/resumes/:id" element={<SavedResume />} />
                  {/* The editor has its own address so a chosen template can be
                  linked and survives a reload (#29). */}
                  <Route
                    path="/resumes/:id/editor"
                    element={<EditResume client={resumeClient} />}
                  />
                  {/* The address this screen occupied until #31, kept working:
                  it was called "design" and somebody may have bookmarked it. */}
                  <Route
                    path="/resumes/:id/design"
                    element={<RedirectToEditor />}
                  />
                  <Route
                    path="/cover-letters"
                    element={
                      <CoverLetters
                        coverClient={coverClient}
                        resumeClient={resumeClient}
                      />
                    }
                  />
                  <Route
                    path="/preferences"
                    element={
                      <Preferences
                        profile={profile}
                        onSaveProfile={saveProfile}
                        usage={usage}
                        usageError={usageError}
                        onRetryUsage={loadUsage}
                        purchases={purchases}
                        onCancelSubscription={cancelSubscription}
                        signOut={signOut}
                      />
                    }
                  />
                  <Route
                    path="/billing/return"
                    element={
                      <BillingReturn
                        onConfirm={confirmCheckout}
                        onDone={() => navigate('/preferences')}
                      />
                    }
                  />
                  {/* `/checkout` is NOT here — it renders outside the shell,
                      above, alongside `/upgrade`. */}
                  <Route
                    path="/plans"
                    element={
                      <Plans
                        usage={usage}
                        usageError={usageError}
                        onRetryUsage={loadUsage}
                        navigate={navigate}
                      />
                    }
                  />
                  <Route
                    path="*"
                    element={<Navigate to="/resumes" replace />}
                  />
                </Routes>
              </Suspense>
            </main>
          </div>
        </ScreenActionSlotProvider>
      </div>
    </SidebarCollapseProvider>
  );
}
