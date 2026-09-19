import { useEffect, useState } from 'react';
import {
  type PurchaseView,
  type UpdateProfileRequest,
  type UsageView,
  type UserProfile,
} from '@cvgs/core';
import { BillingSection } from './BillingSection.js';
import { SettingsRow, SettingsSection } from './SettingsSection.js';
import { Button, Dialog, Field, Input, ThemeToggle } from '../ui/index.js';
import './settings.css';
import { signOut as realSignOut } from '../auth.js';

export interface PreferencesProps {
  profile: UserProfile | null;
  usage: UsageView | null;
  /** True when the usage lookup failed; surfaces the retry below. */
  usageError?: boolean;
  onRetryUsage?: () => void;
  /** Saves the display names; resolves with the updated profile. */
  onSaveProfile?: (input: UpdateProfileRequest) => Promise<UserProfile>;
  /** Payments (#25) — absent when the caller has not wired billing. */
  purchases?: PurchaseView[];
  onCancelSubscription?: () => Promise<void>;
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
  purchases,
  onCancelSubscription,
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

  return (
    <div className="section settings">
      <header className="section__head">
        <h1>Settings</h1>
        <p className="muted">
          Your profile, plan and billing, and how the app looks.
        </p>
      </header>

      <SettingsSection
        title="Profile"
        description="The name on your account. Your email is how you sign in."
      >
        <div className="settings__card">
          <div className="settings__fields">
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
            {/* Shown, not editable: the address is the sign-in identity, and
                changing it is an authentication operation, not a profile write. */}
            <div className="settings__field-wide">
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
            </div>
          </div>

          <div className="settings__footer">
            {save === 'saved' && (
              <p className="settings__note" role="status">
                Profile saved.
              </p>
            )}
            {save === 'error' && (
              <p className="settings__note settings__note--error" role="alert">
                Couldn’t save your profile. Your changes are still here — try
                again.
              </p>
            )}
            <Button
              size="sm"
              disabled={!dirty || save === 'saving' || !onSaveProfile}
              onClick={() => void submit()}
            >
              {save === 'saving' ? 'Saving…' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Plan & billing"
        description="What you’re on, what you’ve used this month, and what you’ve paid. Payments go through PayPal — we never see your card."
      >
        <BillingSection
          usage={usage}
          usageError={usageError}
          onRetryUsage={onRetryUsage}
          purchases={purchases}
          onCancel={onCancelSubscription}
        />
      </SettingsSection>

      <SettingsSection title="Appearance">
        <div className="settings__card">
          <SettingsRow label="Theme" detail="Choose how Resume Graph looks.">
            <ThemeToggle />
          </SettingsRow>
        </div>
      </SettingsSection>

      <SettingsSection title="Session">
        <div className="settings__card">
          <SettingsRow
            label={profile?.email ?? 'Signed in'}
            detail={
              profile?.created_at
                ? `Member since ${new Date(profile.created_at).toLocaleDateString()}`
                : undefined
            }
          >
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void signOut()}
            >
              Sign out
            </Button>
          </SettingsRow>
        </div>
      </SettingsSection>

      <SettingsSection title="Danger zone" tone="danger">
        <div className="settings__card settings__card--danger">
          <SettingsRow
            label="Delete account"
            detail="Permanently delete your account and all your data. This cannot be undone."
          >
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmDelete(true)}
            >
              Delete account
            </Button>
          </SettingsRow>
        </div>
      </SettingsSection>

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
