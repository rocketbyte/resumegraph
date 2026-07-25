import { useEffect, useState } from 'react';
import {
  formatPrice,
  planDetails,
  type UpdateProfileRequest,
  type UsageView,
  type UserProfile,
} from '@cvgs/core';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Field,
  GlassPanel,
  Icon,
  Input,
  ThemeToggle,
} from '../ui/index.js';
import { signOut as realSignOut } from '../auth.js';

export interface PreferencesProps {
  profile: UserProfile | null;
  usage: UsageView | null;
  /** True when the usage lookup failed; surfaces the retry below. */
  usageError?: boolean;
  onRetryUsage?: () => void;
  /** Saves the display names; resolves with the updated profile. */
  onSaveProfile?: (input: UpdateProfileRequest) => Promise<UserProfile>;
  signOut?: () => Promise<void>;
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Account settings: personal details, plan, appearance, session, deletion. */
export function Preferences({
  profile,
  usage,
  usageError,
  onRetryUsage,
  onSaveProfile,
  signOut = realSignOut,
}: PreferencesProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [first, setFirst] = useState(profile?.first_name ?? '');
  const [last, setLast] = useState(profile?.last_name ?? '');
  const [save, setSave] = useState<SaveState>('idle');

  /*
   * The profile arrives after the first render (the shell fetches it), so the
   * fields adopt it when it lands. Keyed on the stored values, not on the object
   * identity, so a re-render never discards what the user is typing.
   */
  useEffect(() => {
    setFirst(profile?.first_name ?? '');
    setLast(profile?.last_name ?? '');
  }, [profile?.first_name, profile?.last_name]);

  const dirty =
    first !== (profile?.first_name ?? '') ||
    last !== (profile?.last_name ?? '');

  async function submit() {
    if (!onSaveProfile) return;
    setSave('saving');
    try {
      await onSaveProfile({ first_name: first.trim(), last_name: last.trim() });
      setSave('saved');
    } catch {
      // The typed values stay put: a failed save must not cost the user their work.
      setSave('error');
    }
  }

  const plan = usage ? planDetails(usage.plan) : null;

  return (
    <div className="section account">
      <header className="section__head">
        <h1>Account Settings</h1>
        <p className="muted">
          Manage your personal information, subscription details, and account
          preferences in one place.
        </p>
      </header>

      <GlassPanel className="account__card">
        <div className="account__card-head">
          <div>
            <h2 className="account__card-title">Profile Information</h2>
            <p className="muted">Update your personal details.</p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            disabled={!dirty || save === 'saving' || !onSaveProfile}
            onClick={() => void submit()}
          >
            {save === 'saving' ? 'Saving…' : 'Save Changes'}
          </Button>
        </div>

        <div className="account__names">
          <Field label="First name">
            {({ id }) => (
              <Input
                id={id}
                value={first}
                autoComplete="given-name"
                onChange={(e) => {
                  setFirst(e.target.value);
                  setSave('idle');
                }}
              />
            )}
          </Field>
          <Field label="Last name">
            {({ id }) => (
              <Input
                id={id}
                value={last}
                autoComplete="family-name"
                onChange={(e) => {
                  setLast(e.target.value);
                  setSave('idle');
                }}
              />
            )}
          </Field>
        </div>

        {/* Shown, not editable: the address is the sign-in identity, and changing
            it is an authentication operation, not a profile field write. */}
        <Field
          label="Email address"
          hint="Your email is your sign-in identity and can’t be changed here."
        >
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              value={profile?.email ?? ''}
              readOnly
              disabled
            />
          )}
        </Field>

        {save === 'saved' && (
          <p className="account__save-note" role="status">
            Profile saved.
          </p>
        )}
        {save === 'error' && (
          <p
            className="account__save-note account__save-note--error"
            role="alert"
          >
            Couldn’t save your profile. Your changes are still here — try again.
          </p>
        )}
      </GlassPanel>

      <div className="account__billing">
        <GlassPanel className="account__card">
          <Badge tone="accent" className="account__plan-tag">
            Current plan
          </Badge>
          {plan && usage ? (
            <>
              <h2 className="account__plan-name">{plan.name}</h2>
              <p className="account__plan-price">
                {formatPrice(plan.price_cents, plan.currency)}
                <span className="muted"> / {plan.cadence}</span>
              </p>

              <ul className="account__includes">
                {plan.includes.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={16} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="account__quota">
                <div
                  className="account__quota-bar"
                  role="img"
                  aria-label={`${usage.used} of ${usage.limit} runs used this period`}
                >
                  <span
                    className="account__quota-fill"
                    style={{
                      width: `${Math.min(100, (usage.used / Math.max(1, usage.limit)) * 100)}%`,
                    }}
                  />
                </div>
                <p className="muted">
                  {usage.used} of {usage.limit} tailoring runs used ·{' '}
                  {usage.period}
                </p>
              </div>
            </>
          ) : usageError ? (
            /* The plan card is where a failed usage lookup is recoverable —
               it degrades to a retry rather than a blank panel. */
            <>
              <p className="muted">Couldn’t load your plan.</p>
              <Button variant="secondary" size="sm" onClick={onRetryUsage}>
                Retry
              </Button>
            </>
          ) : (
            <p className="muted">Loading your plan…</p>
          )}

          {/* Disabled rather than hidden: an explicitly unavailable control is
              information; a button that does nothing is a lie. */}
          <div className="account__plan-actions">
            <Button variant="secondary" size="sm" disabled>
              Change plan
            </Button>
            <span className="muted">Billing isn’t connected yet.</span>
          </div>
        </GlassPanel>

        <GlassPanel className="account__card">
          <h2 className="account__card-title">Payment</h2>
          <p className="muted">
            No payment method is connected. Every plan runs on the free
            allowance while billing is being set up — nothing is charged, and
            there’s nothing to cancel.
          </p>
        </GlassPanel>
      </div>

      <div className="prefs-grid">
        <GlassPanel className="aside-card">
          <h2 className="aside-card__title">
            <Icon name="sparkle" size={16} />
            Appearance
          </h2>
          <p className="muted">Choose how Resume Graph looks.</p>
          <ThemeToggle />
        </GlassPanel>

        <GlassPanel className="aside-card">
          <h2 className="aside-card__title">
            <Icon name="person" size={16} />
            Session
          </h2>
          {profile?.created_at && (
            <p className="muted">
              Member since {new Date(profile.created_at).toLocaleDateString()}
            </p>
          )}
          <Button variant="secondary" onClick={() => void signOut()}>
            Sign out
          </Button>
        </GlassPanel>
      </div>

      <Card className="danger-zone">
        <h2>Delete account</h2>
        <p className="muted">
          Permanently delete your account and all your data. This cannot be
          undone.
        </p>
        <Button variant="danger" onClick={() => setConfirmDelete(true)}>
          Delete account
        </Button>
      </Card>

      <Dialog
        open={confirmDelete}
        title="Delete account"
        onClose={() => setConfirmDelete(false)}
        footer={
          <div className="dialog-actions">
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
          </div>
        }
      >
        {/* The deletion flow is owned by pii-retention-deletion (#23). Until it
            lands this affordance never deletes — it explains it's not yet available. */}
        <p>
          Account deletion isn’t available just yet. It’s coming with our data
          retention &amp; deletion release. No data has been deleted.
        </p>
      </Dialog>
    </div>
  );
}
