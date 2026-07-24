import { useState } from 'react';
import type { UsageView, UserProfile } from '@cvgs/core';
import { Badge, Button, Card, Dialog, ThemeToggle } from '../ui/index.js';
import { signOut as realSignOut } from '../auth.js';

export interface PreferencesProps {
  profile: UserProfile | null;
  usage: UsageView | null;
  signOut?: () => Promise<void>;
}

/** Account, plan, appearance, session, and the delete-account affordance. */
export function Preferences({
  profile,
  usage,
  signOut = realSignOut,
}: PreferencesProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="section">
      <header className="section__head">
        <h1>Preferences</h1>
      </header>

      <Card>
        <h2>Account</h2>
        <p>{profile?.email ?? 'Signed in'}</p>
        {profile?.created_at && (
          <p className="muted">
            Member since {new Date(profile.created_at).toLocaleDateString()}
          </p>
        )}
      </Card>

      <Card>
        <h2>Plan &amp; usage</h2>
        {usage ? (
          <div className="stack">
            <Badge tone="accent" style={{ textTransform: 'capitalize' }}>
              {usage.plan} plan
            </Badge>
            <p>
              {usage.remaining} of {usage.limit} runs left ({usage.period}).
            </p>
          </div>
        ) : (
          <p className="muted">—</p>
        )}
      </Card>

      <Card>
        <h2>Appearance</h2>
        <p className="muted">Choose how cv-graph-stack looks.</p>
        <ThemeToggle />
      </Card>

      <Card>
        <h2>Session</h2>
        <Button variant="secondary" onClick={() => void signOut()}>
          Sign out
        </Button>
      </Card>

      <Card className="danger-zone">
        <h2>Delete account</h2>
        <p className="muted">
          Permanently delete your account and all your data. This cannot be undone.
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
        {/* The deletion flow is owned by pii-retention-deletion (#19). Until it
            lands this affordance never deletes — it explains it's not yet available. */}
        <p>
          Account deletion isn’t available just yet. It’s coming with our data
          retention &amp; deletion release. No data has been deleted.
        </p>
      </Dialog>
    </div>
  );
}
