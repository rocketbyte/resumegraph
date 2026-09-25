import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, ThemeToggle } from '../ui/index.js';
import { signOut as realSignOut } from '../auth.js';
import { m } from '../i18n/index.js';

export interface AccountMenuProps {
  email?: string;
  signOut?: () => Promise<void>;
}

/**
 * Avatar button opening a menu: identity, appearance, Settings, sign out.
 *
 * The appearance control lives here rather than in the bar itself — the
 * reference header carries only the account cluster, and burying a
 * rarely-changed preference behind one click keeps it reachable without
 * cluttering every screen.
 */
export function AccountMenu({
  email,
  signOut = realSignOut,
}: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div className="shell__account" ref={ref}>
      <button
        type="button"
        className="shell__account-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={m.account_menu()}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar name={email || 'User'} />
      </button>
      {open && (
        <div className="shell__account-menu" role="menu">
          {email && <p className="shell__account-email muted">{email}</p>}
          <div className="shell__account-theme">
            <span className="shell__account-theme-label">
              {m.account_appearance()}
            </span>
            <ThemeToggle />
          </div>
          <Link
            to="/preferences"
            role="menuitem"
            className="shell__account-item"
            onClick={() => setOpen(false)}
          >
            {m.nav_settings()}
          </Link>
          <button
            type="button"
            role="menuitem"
            className="shell__account-item"
            onClick={() => void signOut()}
          >
            {m.account_sign_out()}
          </button>
        </div>
      )}
    </div>
  );
}
