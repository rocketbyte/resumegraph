import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Avatar, Icon } from '../ui/index.js';
import { themeController, type ResolvedTheme } from '../ui/theme.js';
import { signOut as realSignOut } from '../auth.js';
import { m } from '../i18n/index.js';

export interface AccountMenuProps {
  name: string;
  email?: string;
  signOut?: () => Promise<void>;
  /** Called when a destination is chosen, so a drawer can close behind it. */
  onNavigate?: () => void;
}

/**
 * The identity row at the foot of the rail, and the menu it opens: Settings,
 * Plans, appearance and sign out.
 *
 * The whole row is the trigger — avatar, name, email and the gear alike — so
 * whichever part someone reaches for opens the same thing. It is a disclosure
 * of ordinary links and buttons rather than an ARIA `menu`, so Tab and Enter
 * work the way they do everywhere else on the page.
 *
 * It opens UPWARD: the row sits at the bottom of the window, and a panel hung
 * below it is drawn off-screen.
 */
export function AccountMenu({
  name,
  email,
  signOut = realSignOut,
  onNavigate,
}: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function go() {
    setOpen(false);
    onNavigate?.();
  }

  return (
    <div className="shell__account" ref={ref}>
      <button
        ref={trigger}
        type="button"
        className="shell__profile"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={m.account_menu()}
        data-current={pathname.startsWith('/preferences') || undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar name={email || name} />
        <span className="shell__profile-text">
          <strong>{name}</strong>
          <small>{email ?? m.nav_signed_in()}</small>
        </span>
        <span className="shell__profile-settings" aria-hidden="true">
          <Icon name="settings" size={16} />
        </span>
      </button>

      {open && (
        <div className="shell__account-menu" id={panelId}>
          <div className="shell__account-head">
            <Avatar name={email || name} size="2.25rem" />
            <span className="shell__account-who">
              <strong>{name}</strong>
              {email && <small>{email}</small>}
            </span>
          </div>

          <Link
            to="/preferences"
            className="shell__account-item"
            aria-current={
              pathname.startsWith('/preferences') ? 'page' : undefined
            }
            onClick={go}
          >
            <Icon name="settings" size={18} />
            {m.nav_settings()}
          </Link>
          <Link
            to="/plans"
            className="shell__account-item"
            aria-current={pathname.startsWith('/plans') ? 'page' : undefined}
            onClick={go}
          >
            <Icon name="card" size={18} />
            {m.account_plans()}
          </Link>

          <div className="shell__account-theme">
            <span className="shell__account-theme-label">
              <Icon name="palette" size={18} />
              {m.account_appearance()}
            </span>
            <ThemeIcons />
          </div>

          <button
            type="button"
            className="shell__account-item shell__account-item--signout"
            onClick={() => void signOut()}
          >
            <Icon name="logout" size={18} />
            {m.account_sign_out()}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Light and dark as two icons, highlighting the theme on screen. Following the
 * system stays a choice on the Settings page; here, one press picks a look.
 */
function ThemeIcons() {
  const [shown, setShown] = useState<ResolvedTheme>(() =>
    themeController.resolved(),
  );
  useEffect(
    () => themeController.subscribe(() => setShown(themeController.resolved())),
    [],
  );

  return (
    <div
      className="shell__theme-icons"
      role="group"
      aria-label={m.theme_group()}
    >
      {(
        [
          ['light', 'sun', m.theme_light()],
          ['dark', 'moon', m.theme_dark()],
        ] as const
      ).map(([theme, icon, label]) => (
        <button
          key={theme}
          type="button"
          className="shell__theme-icon"
          aria-label={label}
          title={label}
          aria-pressed={shown === theme}
          onClick={() => themeController.set(theme)}
        >
          <Icon name={icon} size={16} />
        </button>
      ))}
    </div>
  );
}
