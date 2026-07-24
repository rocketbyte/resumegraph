import { useState } from 'react';
import { Card, ThemeToggle } from '../../ui/index.js';
import { realAuthActions, type AuthActions } from './actions.js';
import { SignInForm } from './SignInForm.js';
import { ResetPasswordForm } from './ResetPasswordForm.js';
import { ValuePanel } from './ValuePanel.js';
import './auth.css';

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
 */
export function AuthPage({
  actions = realAuthActions,
  onAuthenticated,
}: AuthPageProps) {
  const [view, setView] = useState<'signin' | 'reset'>('signin');

  return (
    <main className="auth-page">
      <div className="auth-page__value">
        <ValuePanel />
      </div>

      <div className="auth-page__form">
        <div className="auth-page__form-top">
          <ThemeToggle />
        </div>
        <Card className="auth-card">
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
      </div>
    </main>
  );
}

export default AuthPage;
