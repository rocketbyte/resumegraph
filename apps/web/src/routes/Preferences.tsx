import { useState } from 'react';
import type { UsageView, UserProfile } from '@cvgs/core';
import {
  Badge,
  Button,
  Card,
  Dialog,
  GlassPanel,
  Icon,
  ThemeToggle,
} from '../ui/index.js';
import { signOut as realSignOut } from '../auth.js';

export interface PreferencesProps {
  profile: UserProfile | null;
  usage: UsageView | null;
  /** True when the usage lookup failed; surfaces the retry below. */
  usageError?: boolean;
  onRetryUsage?: () => void;
  signOut?: () => Promise<void>;
}

/** Account, plan, appearance, session, and the delete-account affordance. */
export function Preferences({
  profile,
  usage,
  usageError,
  onRetryUsage,
  signOut = realSignOut,
}: PreferencesProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="section">
      <header className="section__head">
        <h1>Settings</h1>
        <p className="muted">Your account, plan, and how the app looks.</p>
      </header>

      <div className="prefs-grid">
        <GlassPanel className="aside-card">
          <h2 className="aside-card__title">
            <Icon name="person" size={16} />
            Account
          </h2>
          <p>{profile?.email ?? 'Signed in'}</p>
          {profile?.created_at && (
            <p className="muted">
              Member since {new Date(profile.created_at).toLocaleDateString()}
            </p>
          )}
        </GlassPanel>

        <GlassPanel className="aside-card">
          <h2 className="aside-card__title">
            <Icon name="target" size={16} />
            Plan &amp; usage
          </h2>
          {usage ? (
            <>
              <Badge tone="accent" style={{ textTransform: 'capitalize' }}>
                {usage.plan} plan
              </Badge>
              <p>
                {usage.remaining} of {usage.limit} runs left ({usage.period}).
              </p>
            </>
          ) : usageError ? (
            /* The plan screen is where a failed usage lookup is recoverable —
               it degrades to a retry rather than a blank panel. */
            <>
              <p className="muted">Couldn’t load your usage.</p>
              <Button variant="secondary" size="sm" onClick={onRetryUsage}>
                Retry
              </Button>
            </>
          ) : (
            <p className="muted">—</p>
          )}
        </GlassPanel>

        <GlassPanel className="aside-card">
          <h2 className="aside-card__title">
            <Icon name="sparkle" size={16} />
            Appearance
          </h2>
          <p className="muted">Choose how Resume Studio looks.</p>
          <ThemeToggle />
        </GlassPanel>

        <GlassPanel className="aside-card">
          <h2 className="aside-card__title">
            <Icon name="settings" size={16} />
            Session
          </h2>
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
        {/* The deletion flow is owned by pii-retention-deletion (#20). Until it
            lands this affordance never deletes — it explains it's not yet available. */}
        <p>
          Account deletion isn’t available just yet. It’s coming with our data
          retention &amp; deletion release. No data has been deleted.
        </p>
      </Dialog>
    </div>
  );
}
