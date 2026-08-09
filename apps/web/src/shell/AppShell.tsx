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
  type Location,
} from 'react-router-dom';
import {
  parseCheckoutIntent,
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
import { TopBar } from './TopBar.js';
import { TopBarSlotProvider } from './TopBarActions.js';
import { Sidebar } from './Sidebar.js';
import { SidebarCollapseProvider } from './SidebarCollapse.js';
import { Resumes } from '../routes/Resumes.js';
import { TailorWorkspace } from '../features/tailor/TailorWorkspace.js';
import { Preferences } from '../routes/Preferences.js';
import { CoverLetters } from '../routes/CoverLetters.js';
import { BillingReturn } from '../routes/BillingReturn.js';
import { PlanDialog } from '../features/plans/PlanDialog.js';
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
  return <LoadingState scope="app" />;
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

  const startCheckout = useCallback(
    async (item: CheckoutItem) => (await billing.checkout(item)).approval_url,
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
   * Plan selection is a route that renders a modal OVER the current section
   * (#26), so it can be linked to and shared while still reading as an
   * interruption rather than a place you go.
   *
   * `background` is react-router's modal-route pattern: an in-app navigation
   * carries the location it opened from, so the section behind stays rendered
   * and closing returns to it. A deep link from the marketing site has no
   * background, so Documents renders beneath.
   */
  const background = (
    location.state as { background?: Location } | null | undefined
  )?.background;
  const planRouteOpen = location.pathname === '/plans';
  const planIntent = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return parseCheckoutIntent({
      plan: params.get('plan'),
      pack: params.get('pack'),
    });
  }, [location.search]);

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
  return (
    <SidebarCollapseProvider>
      <div className="shell">
        {/*
        The sidebar owns the full viewport height and carries the brand, per the
        design; the top bar spans only the content column beside it.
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
          />
        </div>
        <TopBarSlotProvider value={actionSlot}>
          <div className="shell__body">
            <TopBar
              email={profile?.email}
              signOut={signOut}
              onToggleNav={() => setDrawerOpen((o) => !o)}
              actionSlotRef={setActionSlot}
            />
            <main className="shell__main">
              <Suspense fallback={<RouteFallback />}>
                <Routes location={background ?? location}>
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
                  {/* Arrived directly at /plans (a marketing deep link): Documents
                  renders beneath the modal. With a background it never matches. */}
                  <Route
                    path="/plans"
                    element={<Resumes client={resumeClient} />}
                  />
                  <Route
                    path="*"
                    element={<Navigate to="/resumes" replace />}
                  />
                </Routes>
              </Suspense>

              {planRouteOpen && (
                <PlanDialog
                  usage={usage}
                  intent={planIntent}
                  onCheckout={startCheckout}
                  onClose={() =>
                    // Back to what was underneath. Without a background there is no
                    // in-app history entry to pop, so fall back to the landing
                    // section rather than leaving the site.
                    background
                      ? navigate(-1)
                      : navigate('/resumes', { replace: true })
                  }
                />
              )}
            </main>
          </div>
        </TopBarSlotProvider>
      </div>
    </SidebarCollapseProvider>
  );
}
