import { useEffect, useState } from 'react';
import { realAuthActions, type AuthActions } from './actions.js';
import { SignInForm } from './SignInForm.js';
import { ResetPasswordForm } from './ResetPasswordForm.js';
import { ValuePanel } from './ValuePanel.js';
import { landingUrl, legalUrls } from './landingUrl.js';
import { appCheckEnabled } from '../../app-check.js';
import {
  LOCALE_NAMES,
  changeLocale,
  locales,
  m,
  rich,
  useLocale,
} from '../../i18n/index.js';
import { BrandMark } from '@/components/BrandMark';
import { Card } from '@/components/Card';
import { themeController } from '@/lib/theme';

export interface AuthPageProps {
  /** Injectable for tests; defaults to the real Firebase-backed actions. */
  actions?: AuthActions;
  /** Called after a successful sign-in / account creation. */
  onAuthenticated?: () => void;
}

/**
 * Signed-out entry surface: value/demo panel beside the auth form. On narrow
 * viewports the form stacks first so it's reachable without scrolling past the
 * marketing content. The signed-out/in gate is wired by the app shell (#16).
 *
 * ALWAYS LIGHT. It continues the landing page, which is light, so it is pinned
 * light while it is on screen — neither the OS setting nor a stored preference
 * changes it. Signing in releases the pin and the account's preference applies.
 * There is no theme control here for the same reason.
 */
export function AuthPage({
  actions = realAuthActions,
  onAuthenticated,
}: AuthPageProps) {
  const [view, setView] = useState<'signin' | 'reset'>('signin');
  // Re-renders the page in place on a language switch, so a half-typed email
  // survives it.
  const locale = useLocale();
  useEffect(() => themeController.pin('light'), []);

  return (
    <main className="grid min-h-dvh grid-cols-[1.05fr_0.95fr] bg-white [--band-accent:#0c6ade] [--band-from:#e9f1fd] [--band-ink:#101418] [--band-to:#eceefd] [--lp-ink:#101418] [--lp-line:#e6eaf0] max-[900px]:grid-cols-1">
      <div className="relative flex overflow-hidden bg-[linear-gradient(100deg,var(--band-from)_0%,var(--band-to)_100%)] px-[clamp(var(--space-6),6vw,5rem)] py-(--space-8) text-(--band-ink) before:pointer-events-none before:absolute before:inset-0 before:bg-[linear-gradient(rgba(12,106,222,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(12,106,222,0.06)_1px,transparent_1px)] before:bg-size-[36px_36px] before:[mask-image:radial-gradient(ellipse_70%_60%_at_70%_75%,#000,transparent)] before:content-[''] after:pointer-events-none after:absolute after:-right-[14rem] after:-bottom-[16rem] after:size-[34rem] after:rounded-(--radius-full) after:bg-[radial-gradient(closest-side,rgba(12,106,222,0.08),transparent)] after:content-[''] max-[900px]:order-2 max-[900px]:hidden max-[900px]:border-e-0">
        <ValuePanel />
      </div>

      <div className="relative z-2 -ms-[2.5rem] flex items-center justify-center rounded-l-[2.5rem] bg-white pt-(--space-6) pr-(--space-5) pb-[calc(var(--space-6)+4.5rem)] pl-[calc(var(--space-5)+2.5rem)] shadow-[-1px_0_0_rgba(16,20,24,0.04),-28px_0_60px_-28px_rgba(16,20,24,0.22)] max-[900px]:order-1 max-[900px]:ms-0 max-[900px]:rounded-none max-[900px]:px-(--space-5) max-[900px]:shadow-none">
        <div className="flex w-full max-w-[27rem] flex-col gap-(--space-4) motion-safe:animate-auth-rise">
          {/*
            The brand, for the narrow layout only — there the value panel is
            hidden, so without this the first screen carries no mark at all.
            Like the panel's, it leads back to the landing page.
          */}
          <a
            className="group/brand hidden items-center justify-center gap-(--space-2) self-center no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-focus-ring) max-[900px]:flex"
            href={landingUrl(locale)}
          >
            <span className="grid size-7 flex-none place-items-center [&_svg]:size-full">
              <BrandMark />
            </span>
            <strong className="font-heading font-bold tracking-(--tracking-snug) text-(--color-brand-ink) group-hover/brand:text-[#0c6ade]">
              Resume Graph
            </strong>
          </a>

          <Card className="w-full rounded-[1.6rem] border-(--lp-line) bg-white px-(--space-5) py-(--space-6) shadow-[0_24px_60px_-36px_rgba(16,20,24,0.28)] max-[420px]:px-(--space-4) max-[420px]:py-(--space-5)">
            {view === 'signin' ? (
              <SignInForm
                actions={actions}
                onForgotPassword={() => setView('reset')}
                onAuthenticated={onAuthenticated}
              />
            ) : (
              <ResetPasswordForm
                actions={actions}
                onBack={() => setView('signin')}
              />
            )}
          </Card>

          {/*
            The landing page's hero reassurance, verbatim (`locale.ts`,
            `ui.heroTrust`) — the last three risks, removed at the point of
            action rather than a scroll away from it.

            It states NO ALLOWANCE, and that is the marketing sheet's decision
            carried over rather than an omission: a reassurance line is the
            wrong place for a figure that has to stay in step with the meter.
            The plans screen states it, rendered from the catalog.

            Privacy is not in this line. It moved to the value panel, where it
            has room to be the FAQ's actual answer instead of a fragment.
          */}
          <p className="flex flex-wrap justify-center gap-(--space-2) text-(length:--text-xs) text-(--color-text-muted) [&>span+span]:before:me-(--space-2) [&>span+span]:before:text-(--color-text-subtle) [&>span+span]:before:content-['·']">
            <span>{m.auth_trust_free()}</span>
            <span>{m.auth_trust_card()}</span>
            <span>{m.auth_trust_time()}</span>
          </p>

          {/* Signed out, Settings is out of reach — so the choice is here too. */}
          <div
            className="flex justify-center gap-(--space-1)"
            role="group"
            aria-label={m.settings_language()}
          >
            {locales.map((option) => (
              <button
                key={option}
                type="button"
                lang={option}
                aria-pressed={option === locale}
                onClick={() => changeLocale(option)}
                className="cursor-pointer rounded-(--radius-sm) bg-transparent px-(--space-2) py-(--space-1) text-(length:--text-xs) text-(--color-text-muted) hover:text-(--color-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) aria-pressed:font-semibold aria-pressed:text-(--color-text)"
              >
                {LOCALE_NAMES[option]}
              </button>
            ))}
          </div>
        </div>

        {/* The legal pages, small at the very bottom, as on any sign-up form. */}
        <div className="absolute inset-x-0 bottom-(--space-4) grid justify-items-center gap-(--space-1) px-(--space-5) text-center text-(length:--text-xs)">
          {/*
            reCAPTCHA's own notice, which Google requires when its corner badge
            is hidden (styles.css) — shown only when App Check is in use.
          */}
          {appCheckEnabled() && (
            <p className="max-w-[26rem] leading-[1.5] text-(--color-text-subtle) [&_a]:text-inherit [&_a]:underline">
              {rich(m.auth_recaptcha, {
                privacy: (
                  <a href="https://policies.google.com/privacy">
                    {m.auth_recaptcha_privacy()}
                  </a>
                ),
                terms: (
                  <a href="https://policies.google.com/terms">
                    {m.auth_recaptcha_terms()}
                  </a>
                ),
              })}
            </p>
          )}
          <nav
            className="flex justify-center gap-(--space-4) [&_a]:text-(--color-text-subtle) [&_a]:no-underline [&_a:hover]:text-(--color-text) [&_a:hover]:underline"
            aria-label={m.auth_legal_label()}
          >
            <a href={legalUrls(locale).privacy}>{m.auth_legal_privacy()}</a>
            <a href={legalUrls(locale).terms}>{m.auth_legal_terms()}</a>
          </nav>
        </div>
      </div>
    </main>
  );
}

export default AuthPage;
