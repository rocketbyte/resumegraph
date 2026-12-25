import { track } from '../analytics.js';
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
  holdsLiveSubscription,
  ownerTimeZone,
  parseCheckoutCode,
  UnauthorizedError,
  type ReferralInvite as ReferralDiscountInvite,
  type UpdateProfileRequest,
  type UserProfile,
} from '@resumegraph/core';
import {
  createAccountClient,
  createApplicationClient,
  createBillingClient,
  createCouponClient,
  createGetStartedClient,
  createReferralClient,
  createShareClient,
  createCalendarClient,
  type AccountClient,
  type ApplicationClient,
  type BillingClient,
  type CouponClient,
  type CoverLetterClient,
  type GetStartedClient,
  type ReferralClient,
  type ShareClient,
  type CalendarClient,
  type ResumeClient,
} from '../api.js';
import {
  currentSignInMethod,
  currentUserEmail,
  emailVerificationPending,
  reauthenticate as realReauthenticate,
  recheckVerification,
  resendVerification,
  type SignInMethod,
} from '../auth.js';
import { VerifyEmailBanner } from '../features/account/VerifyEmailBanner.js';
import { saveFile } from '../features/account/saveFile.js';
import { SidebarInset } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { ScreenActionSlotProvider } from './ScreenActions.js';
import { EditResume, SavedResume } from '../routes/documentRoutes.js';
import { ShellToggle } from './ShellControls.js';
import { Sidebar } from './Sidebar.js';
import { showsTailorButton, TailorButton } from './TailorButton.js';
import { BrandMark } from '@/components/BrandMark';
import { SidebarCollapseProvider } from './SidebarCollapse.js';
import { Resumes } from '../routes/Resumes.js';
import { InterviewLauncherProvider } from '../features/tailor/InterviewLauncher.js';
import { DocumentLinksProvider } from '../features/applications/documentLinks.js';
import { SharesProvider } from '../features/sharing/sharing.js';
import { UpNextProvider, useUpNext } from '../features/reminders/upNext.js';
import { GoogleCalendarProvider } from '../features/google-calendar/googleCalendar.js';
import { GoogleCalendarReturn } from '../features/google-calendar/GoogleCalendarReturn.js';
import { GOOGLE_RETURN_PATH } from '../features/google-calendar/returnAddress.js';
import { Preferences } from '../routes/Preferences.js';
import { CoverLetters } from '../routes/CoverLetters.js';
import { Assessments } from '../routes/Assessments.js';
import { AssessmentFlow } from '../features/assessments/AssessmentFlow.js';
import {
  createAssessmentsClient,
  type AssessmentsClient,
} from '../api/assessments.js';
import { BillingReturn } from '../routes/BillingReturn.js';
import { Checkout } from '../routes/Checkout.js';
import { Upgrade } from '../routes/Upgrade.js';
import { checkoutPath } from '../features/plans/checkoutPath.js';
import { BillingProvider } from '../features/billing/BillingProvider.js';
import { useBillingState } from '../features/billing/billingState.js';
import { BillingNotices } from '../features/billing/BillingNotices.js';
import { BackgroundResumes } from './BackgroundResumes.js';
import {
  adoptAccountLocale,
  hasRememberedLocale,
  hasRememberedZone,
  setActiveZone,
  useActiveZone,
  markLocaleUnsaved,
} from '../i18n';
import { LoadingState } from '@/components/LoadingState';
import {
  PAGE_ARRIVAL,
  SCREEN_ACTIONS,
  SHELL_BODY,
  SHELL_MAIN,
} from './shellStyles.js';
import { cn } from '@/lib/utils';

// Same reasoning: it mounts the same editor, so every other route would pay for
// it too.
const GlobalResume = lazy(() =>
  import('../routes/GlobalResume.js').then((m) => ({
    default: m.GlobalResume,
  })),
);

// The browser extension's sign-in (#141): one small page, loaded only there.
const ExtensionConnect = lazy(
  () => import('../features/extension/ExtensionConnect.js'),
);

// Tailoring is a full-screen wizard (#139) with its own animation library;
// only opening it pays for that.
const TailorWizard = lazy(
  () => import('../features/tailor-wizard/TailorWizard.js'),
);

// The board brings its drag-and-drop library; only this section pays for it.
const Applications = lazy(() =>
  import('../routes/Applications.js').then((m) => ({
    default: m.Applications,
  })),
);
const Calendar = lazy(() =>
  import('../routes/Calendar.js').then((m) => ({
    default: m.Calendar,
  })),
);
const Referral = lazy(() =>
  import('../routes/Referral.js').then((m) => ({
    default: m.Referral,
  })),
);
const ReferralInvite = lazy(() =>
  import('../routes/ReferralInvite.js').then((m) => ({
    default: m.ReferralInvite,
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
  /** Injectable for tests; the job applications and their document links (#125). */
  applicationClient?: ApplicationClient;
  /** Injectable for tests; resumes shared as links and their counts (#142). */
  shareClient?: ShareClient;
  /** Injectable for tests; the owner's Google calendar (#177). */
  calendarClient?: CalendarClient;
  /** Injectable for tests; skills assessments and their scores (#146). */
  assessmentsClient?: AssessmentsClient;
  /** Injectable for tests; the referral program (#160). */
  referralClient?: ReferralClient;
  /** Injectable for tests; redeeming a coupon (#164). */
  couponClient?: CouponClient;
  /** Injectable for tests; the Get started checklist (#170). */
  getStartedClient?: GetStartedClient;
  /** Called when an owner-scoped request returns 401 (session expired). */
  onUnauthorized?: () => void;
  /** Injectable sign-out for the account menu / preferences (defaults to real). */
  signOut?: () => Promise<void>;
  /** Injectable for tests: confirming it is the owner before deletion (#28). */
  reauthenticate?: (password?: string) => Promise<void>;
  /** Injectable for tests: what re-authentication asks for. */
  signInMethod?: () => SignInMethod | null;
  /**
   * Asking a password account to verify its address (#98). Absent unless the
   * build turns it on (`VITE_REQUIRE_VERIFIED_EMAIL=1`), together with the
   * API's `CVGS_REQUIRE_VERIFIED_EMAIL`.
   */
  emailVerification?: {
    pending: () => boolean;
    resend: () => Promise<void>;
    recheck: () => Promise<boolean>;
  } | null;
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

/**
 * `/plans` → `/upgrade`, preserving the query. The Upgrade page is the one
 * place plans are chosen; the old address stays working because the marketing
 * site and sign-in links carry `/plans?plan=pro`.
 */
function RedirectToUpgrade() {
  const { search } = useLocation();
  return <Navigate to={`/upgrade${search}`} replace />;
}

/**
 * The root address: Applications while a job search is running — any open
 * application — else Documents (#127). The loading state shows until it is
 * known, rather than one section flashing before the other. A failed read
 * falls back to Documents.
 */
function Landing() {
  const { data, failed } = useUpNext();
  if (failed) return <Navigate to="/resumes" replace />;
  if (!data) return <LoadingState />;
  return (
    <Navigate
      to={data.active_applications > 0 ? '/applications' : '/resumes'}
      replace
    />
  );
}

/** Shown while a code-split route module loads. */
function RouteFallback() {
  return <LoadingState />;
}

/**
 * Authenticated layout: sidebar + routed section outlet, inside the billing
 * state every screen reads (#75).
 */
export function AppShell(props: AppShellProps) {
  const client = useMemo(
    () => props.accountClient ?? createAccountClient(),
    [props.accountClient],
  );
  const billing = useMemo(
    () => props.billingClient ?? createBillingClient(),
    [props.billingClient],
  );
  const applications = useMemo(
    () => props.applicationClient ?? createApplicationClient(),
    [props.applicationClient],
  );
  const shares = useMemo(
    () => props.shareClient ?? createShareClient(),
    [props.shareClient],
  );
  const calendar = useMemo(
    () => props.calendarClient ?? createCalendarClient(),
    [props.calendarClient],
  );
  return (
    <BillingProvider
      accountClient={client}
      billingClient={billing}
      onUnauthorized={props.onUnauthorized}
    >
      <DocumentLinksProvider client={applications}>
        <SharesProvider client={shares}>
          <UpNextProvider client={applications}>
            <GoogleCalendarProvider client={calendar}>
              <InterviewLauncherProvider>
                <ShellLayout {...props} client={client} />
              </InterviewLauncherProvider>
            </GoogleCalendarProvider>
          </UpNextProvider>
        </SharesProvider>
      </DocumentLinksProvider>
    </BillingProvider>
  );
}

function ShellLayout({
  client,
  resumeClient,
  coverClient,
  assessmentsClient,
  referralClient,
  couponClient,
  getStartedClient: injectedGetStarted,
  onUnauthorized,
  signOut,
  reauthenticate = realReauthenticate,
  signInMethod = currentSignInMethod,
  emailVerification = import.meta.env.VITE_REQUIRE_VERIFIED_EMAIL === '1'
    ? {
        pending: emailVerificationPending,
        resend: resendVerification,
        recheck: recheckVerification,
      }
    : null,
  sessionEmail = currentUserEmail,
  initialDestination,
}: AppShellProps & { client: AccountClient }) {
  const navigate = useNavigate();
  const location = useLocation();
  const getStartedClient = useMemo(
    () => injectedGetStarted ?? createGetStartedClient(),
    [injectedGetStarted],
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  /*
   * On a device with no remembered language, the one on screen is the
   * browser's guess and the account may say otherwise. Showing the shell
   * before the profile answers would paint it in one language and flip it to
   * the other; holding the loading screen one request longer means the first
   * words anyone reads are already in their language. A device that remembers
   * one renders at once — every adoption and choice keeps it current. The
   * time zone is waited for the same way, so no time is drawn and then moved.
   */
  const [accountSettled, setAccountSettled] = useState(
    () => hasRememberedLocale() && hasRememberedZone(),
  );
  /* Held here so a change of zone redraws every screen under the shell. */
  useActiveZone();
  /*
   * Billing (#25, #75) is held by `BillingProvider`, not here: the plan card,
   * the rail's plan chip, the quota bar and every AI action read the same
   * cached view, so a purchase lands everywhere at once.
   */
  const billing = useBillingState();
  const { usage, usageError } = billing;
  const assessments = useMemo(
    () => assessmentsClient ?? createAssessmentsClient(),
    [assessmentsClient],
  );
  const referrals = useMemo(
    () => referralClient ?? createReferralClient(),
    [referralClient],
  );
  const coupons = useMemo(
    () => couponClient ?? createCouponClient(),
    [couponClient],
  );
  /*
   * The buyer's referral discount, read when the plans or checkout open so
   * both price exactly what the server will discount (#160). Unknown or failed
   * reads show none; the server still applies it.
   */
  const buying =
    location.pathname === '/checkout' || location.pathname === '/upgrade';
  const [invite, setInvite] = useState<ReferralDiscountInvite | null>(null);
  /* Whether checkout may offer the referral code field (#160). */
  const [canApplyCode, setCanApplyCode] = useState(false);
  useEffect(() => {
    if (!buying) return;
    let alive = true;
    referrals
      .overview()
      .then((o) => {
        if (!alive) return;
        setInvite(o.invited);
        setCanApplyCode(o.can_claim);
      })
      .catch(() => {
        if (!alive) return;
        setInvite(null);
        setCanApplyCode(false);
      });
    return () => {
      alive = false;
    };
  }, [buying, referrals]);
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

  useEffect(() => {
    let alive = true;
    client
      .getMe()
      /*
       * The stored profile wins; the local session fills the gap for accounts
       * created before the email was captured, and for dev-auth, where the API
       * never sees a token at all. Without it the shell shows "Your account".
       */
      .then((p) => {
        if (!alive) return;
        setActiveZone(ownerTimeZone(p));
        setProfile(p.email ? p : { ...p, email: sessionEmail() });
        const unsaved = adoptAccountLocale(p.locale);
        setAccountSettled(true);
        if (unsaved) {
          void client
            .updateMe({ locale: unsaved })
            .catch(() => markLocaleUnsaved(unsaved));
        }
      })
      .catch((err) => {
        if (alive) setAccountSettled(true);
        on401(err);
      });
    return () => {
      alive = false;
    };
  }, [client, on401, sessionEmail]);

  /*
   * The shell owns the profile, so a save has to land here — otherwise the
   * sidebar keeps showing the old name until a reload.
   */
  const saveProfile = useCallback(
    async (input: UpdateProfileRequest) => {
      const updated = await client.updateMe(input);
      if (input.time_zone) setActiveZone(ownerTimeZone(updated));
      setProfile(updated);
      return updated;
    },
    [client],
  );

  const exportData = useCallback(async () => {
    const { blob, filename } = await client.exportData();
    saveFile(blob, filename);
  }, [client]);

  /* Always a fresh sign-in first: the server refuses a stale one anyway, and
     asking up front saves the person a failed attempt. */
  const deleteAccount = useCallback(
    async (password?: string) => {
      await reauthenticate(password);
      return client.deleteAccount();
    },
    [client, reauthenticate],
  );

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
   * navigated. Opening a resume from halfway down the library would land you
   * halfway down the resume.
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
   * somebody to a payment provider. The address selects; `Upgrade` reads it and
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
  if (!accountSettled) return <LoadingState />;

  if (location.pathname === '/upgrade') {
    return (
      <Upgrade
        usage={usage}
        onStart={(item) => navigate(checkoutPath(item))}
        onSwitchTerm={billing.switchTerm}
        onBack={() => navigate(-1)}
        invite={invite}
      />
    );
  }

  /*
   * A topic's assessment stands alone the same way (#146): a test wants the
   * whole screen, and its own Back and Leave are the ways out. Keyed by topic
   * so moving between topics starts each one fresh.
   */
  const assessment = /^\/assessments\/([^/]+?)(\/take)?\/?$/.exec(
    location.pathname,
  );
  if (assessment) {
    const slug = decodeURIComponent(assessment[1]);
    return (
      <AssessmentFlow
        key={slug}
        client={assessments}
        slug={slug}
        taking={Boolean(assessment[2])}
      />
    );
  }

  if (location.pathname === '/checkout') {
    const held = usage?.subscription;
    /* A coupon's own condition (#164); the server decides again on redeem. */
    const canRedeemCoupon =
      usage !== null && !holdsLiveSubscription(held, new Date());
    const freeForever =
      held?.complimentary === true &&
      held.status === 'active' &&
      !held.current_period_end;
    return (
      <Checkout
        onStartCheckout={async (item) => {
          const started = await billing.checkout(item);
          track('checkout-started');
          return started;
        }}
        onConfirm={async (reference) => {
          const applied = await billing.confirm(reference);
          if (applied) track('purchased');
          return applied;
        }}
        onBack={() => navigate(-1)}
        invite={invite}
        canApplyCode={canApplyCode || canRedeemCoupon}
        onApplyCode={async (input) => {
          if (parseCheckoutCode(input)?.kind === 'coupon') {
            await coupons.redeem(input);
            await billing.refresh();
            return;
          }
          const { invited } = await referrals.claim(input);
          setInvite(invited);
          setCanApplyCode(false);
        }}
        freeForever={freeForever}
      />
    );
  }

  return (
    <TooltipProvider>
      <SidebarCollapseProvider>
        {/*
        The sidebar owns the full height: brand, the primary action, the
        sections, the plan and the account. There is no top bar — a band of
        chrome on every screen cost the workspace its height everywhere.
      */}
        <Sidebar
          usage={usage}
          profile={profile}
          onNavigate={() => undefined}
          email={profile?.email}
          signOut={signOut}
          getStartedClient={getStartedClient}
        />
        <SidebarInset className="h-svh min-w-0 overflow-hidden">
          <ScreenActionSlotProvider value={actionSlot}>
            <div className={cn(SHELL_BODY, 'h-full')} ref={bodyRef}>
              {/* A phone's top bar: the menu at the left edge, beside the
                  drawer it opens, the brand, and the one action at the right. */}
              <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-1 border-b border-(--color-border) bg-(--color-surface) ps-2 pe-3 md:hidden">
                <ShellToggle />
                <span className="flex min-w-0 items-center gap-2 font-heading text-base font-semibold tracking-[-0.015em] text-(--color-text)">
                  <span className="flex size-7 shrink-0 items-center justify-center">
                    <BrandMark />
                  </span>
                  <span className="truncate">Resume Graph</span>
                </span>
                {showsTailorButton(location.pathname) && (
                  <TailorButton className="ms-auto" />
                )}
              </header>
              {/*
              A screen's own actions — save and export in the editor — float
              over the content rather than reserving a row of it. Empty on every
              screen that has none, and then it is not there at all.
            */}
              <div className={SCREEN_ACTIONS} ref={setActionSlot} />
              <main
                className={cn(
                  SHELL_MAIN,
                  PAGE_ARRIVAL,
                  'md:ps-[calc(var(--space-5)+1.25rem)]',
                )}
              >
                {emailVerification?.pending() && (
                  <VerifyEmailBanner
                    email={profile?.email ?? sessionEmail() ?? ''}
                    resend={emailVerification.resend}
                    recheck={emailVerification.recheck}
                  />
                )}
                <BillingNotices />
                <BackgroundResumes client={resumeClient} />
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    {/* Documents is the landing section — there is no separate
                  dashboard, and /resumes stays the canonical path for it. */}
                    <Route path="/" element={<Landing />} />
                    <Route
                      path="/resumes"
                      element={<Resumes client={resumeClient} />}
                    />
                    {/* The career record — the source every document is made from
                  (#40). Its own address, above Documents in the nav. */}
                    <Route path="/global-resume" element={<GlobalResume />} />
                    <Route
                      path="/assessments"
                      element={<Assessments client={assessments} />}
                    />
                    <Route path="/resumes/new" element={<TailorWizard />} />
                    {/*
                An interview that was never finished, picked up again. Its own
                path rather than a query flag, so it is linkable and so the
                saved-resume page keeps meaning "a finished document".
              */}
                    <Route
                      path="/resumes/:id/interview"
                      element={<TailorWizard />}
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
                    {/* The job search (#123). `/new` opens the add dialog over
                  the board, so it can be linked and Back closes it. */}
                    <Route path="/applications" element={<Applications />} />
                    <Route
                      path="/calendar"
                      element={
                        <Calendar
                          profile={profile}
                          onSaveProfile={saveProfile}
                        />
                      }
                    />
                    <Route
                      path={GOOGLE_RETURN_PATH}
                      element={<GoogleCalendarReturn />}
                    />
                    <Route
                      path="/referral"
                      element={<Referral client={referrals} />}
                    />
                    {/* A shared referral link (#160): claimed once signed in. */}
                    <Route
                      path="/invite/:code"
                      element={<ReferralInvite client={referrals} />}
                    />
                    <Route
                      path="/applications/new"
                      element={<Applications />}
                    />
                    <Route
                      path="/applications/:id"
                      element={<Applications />}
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
                      path="/extension/connect"
                      element={<ExtensionConnect />}
                    />
                    <Route
                      path="/preferences"
                      element={
                        <Preferences
                          profile={profile}
                          onSaveProfile={saveProfile}
                          usage={usage}
                          usageError={usageError}
                          onRetryUsage={() => void billing.refresh()}
                          purchases={billing.purchases}
                          onCancelSubscription={billing.cancel}
                          signOut={signOut}
                          onExportData={exportData}
                          onDeleteAccount={deleteAccount}
                          signInMethod={signInMethod() ?? 'password'}
                        />
                      }
                    />
                    <Route
                      path="/billing/return"
                      element={
                        <BillingReturn
                          onConfirm={billing.confirm}
                          onDone={() => navigate('/preferences')}
                        />
                      }
                    />
                    {/* `/checkout` is NOT here — it renders outside the shell,
                      above, alongside `/upgrade`. */}
                    <Route path="/plans" element={<RedirectToUpgrade />} />
                    <Route
                      path="*"
                      element={<Navigate to="/resumes" replace />}
                    />
                  </Routes>
                </Suspense>
              </main>
            </div>
          </ScreenActionSlotProvider>
        </SidebarInset>
        <Toaster position="bottom-right" />
      </SidebarCollapseProvider>
    </TooltipProvider>
  );
}
