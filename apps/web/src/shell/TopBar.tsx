import { ThemeToggle } from '../ui/index.js';
import { AccountMenu } from './AccountMenu.js';

export interface TopBarProps {
  email?: string;
  signOut?: () => Promise<void>;
  onToggleNav: () => void;
}

/** Top bar: mobile nav toggle, brand, theme toggle, account menu. */
export function TopBar({ email, signOut, onToggleNav }: TopBarProps) {
  return (
    <header className="shell__topbar">
      <div className="shell__topbar-left">
        <button
          type="button"
          className="ui-btn ui-btn--ghost ui-btn--sm shell__nav-toggle"
          aria-label="Toggle navigation"
          onClick={onToggleNav}
        >
          ☰
        </button>
        <div className="shell__brand">
          <span className="auth-logo" aria-hidden="true">
            cv
          </span>
          <strong>cv-graph-stack</strong>
        </div>
      </div>
      <div className="shell__topbar-right">
        <ThemeToggle />
        <AccountMenu email={email} signOut={signOut} />
      </div>
    </header>
  );
}
