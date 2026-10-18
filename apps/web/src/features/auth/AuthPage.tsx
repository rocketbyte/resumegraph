import { useEffect, useState } from 'react';
import { realAuthActions, type AuthActions } from './actions.js';
import { SignInForm } from './SignInForm.js';
import { ResetPasswordForm } from './ResetPasswordForm.js';
import { ValuePanel } from './ValuePanel.js';
import { landingUrl, legalUrls } from './landingUrl.js';
import { appCheckEnabled } from '../../app-check.js';
import './auth.css';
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
    <main className="auth-page">
      <div className="auth-page__value">
        <ValuePanel />
      </div>

      <div className="auth-page__form">
        <div className="auth-page__column">
          {/*
            The brand, for the narrow layout only — there the value panel is
            hidden, so without this the first screen carries no mark at all.
            Like the panel's, it leads back to the landing page.
          */}
          <a className="auth-page__brand" href={landingUrl(locale)}>
            <span className="auth-logo">
              <BrandMark />
            </span>
            <strong>Resume Graph</strong>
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
          <p className="auth-page__trust">
            <span>{m.auth_trust_free()}</span>
            <span>{m.auth_trust_card()}</span>
            <span>{m.auth_trust_time()}</span>
          </p>

          {/* Signed out, Settings is out of reach — so the choice is here too. */}
          <div
            className="auth-page__lang"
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
              >
                {LOCALE_NAMES[option]}
              </button>
            ))}
          </div>
        </div>

        {/* The legal pages, small at the very bottom, as on any sign-up form. */}
        <div className="auth-page__foot">
          {/*
            reCAPTCHA's own notice, which Google requires when its corner badge
            is hidden (styles.css) — shown only when App Check is in use.
          */}
          {appCheckEnabled() && (
            <p className="auth-page__recaptcha">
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
          <nav className="auth-page__legal" aria-label={m.auth_legal_label()}>
            <a href={legalUrls(locale).privacy}>{m.auth_legal_privacy()}</a>
            <a href={legalUrls(locale).terms}>{m.auth_legal_terms()}</a>
          </nav>
        </div>
      </div>
    </main>
  );
}

export default AuthPage;
