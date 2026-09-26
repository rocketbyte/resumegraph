import { useEffect, useState } from 'react';
import {
  type AccountDeletionResponse,
  type PurchaseView,
  type UpdateProfileRequest,
  type UsageView,
  type UserProfile,
} from '@cvgs/core';
import { BillingSection } from './BillingSection.js';
import { SettingsRow, SettingsSection } from './SettingsSection.js';
import {
  Button,
  Field,
  Input,
  SegmentedControl,
  ThemeToggle,
} from '../ui/index.js';
import './settings.css';
import { signOut as realSignOut, type SignInMethod } from '../auth.js';
import { TooManyAttemptsError } from '../api.js';
import { DeleteAccountDialog } from './DeleteAccountDialog.js';
import {
  LOCALE_NAMES,
  changeLocale,
  formatDate,
  locales,
  m,
  markLocaleUnsaved,
  type Locale,
  useLocale,
  useUnsavedLocale,
} from '../i18n/index.js';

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
  /** Saves a copy of everything held about the account (#28). */
  onExportData?: () => Promise<void>;
  /** Re-authenticates, then deletes the account (#28). Absent hides deletion. */
  onDeleteAccount?: (password?: string) => Promise<AccountDeletionResponse>;
  /** What re-authentication will ask for. */
  signInMethod?: SignInMethod;
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';
type ExportState = 'idle' | 'working' | 'error' | 'limited';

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
  onExportData,
  onDeleteAccount,
  signInMethod = 'password',
}: PreferencesProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [exporting, setExporting] = useState<ExportState>('idle');

  async function exportData() {
    if (!onExportData) return;
    setExporting('working');
    try {
      await onExportData();
      setExporting('idle');
    } catch (error) {
      setExporting(error instanceof TooManyAttemptsError ? 'limited' : 'error');
    }
  }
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

  const locale = useLocale();
  const unsavedLocale = useUnsavedLocale();
  /*
   * Switched at once, then saved to the account so every other device starts
   * in it. The save is not awaited: the app re-renders in the new language
   * immediately, and a failed save only means other devices keep theirs.
   */
  function chooseLocale(next: Locale) {
    changeLocale(next);
    markLocaleUnsaved(null);
    void onSaveProfile?.({ locale: next }).catch(() => markLocaleUnsaved(next));
  }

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
        <h1>{m.settings_title()}</h1>
        <p className="muted">{m.settings_lede()}</p>
      </header>

      <SettingsSection
        title={m.settings_profile()}
        description={m.settings_profile_desc()}
      >
        <div className="settings__card">
          <div className="settings__fields">
            <Field label={m.settings_first_name()}>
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
            <Field label={m.settings_last_name()}>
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
              <Field label={m.settings_email()} hint={m.settings_email_hint()}>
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
                {m.settings_profile_saved()}
              </p>
            )}
            {save === 'error' && (
              <p className="settings__note settings__note--error" role="alert">
                {m.settings_profile_error()}
              </p>
            )}
            <Button
              size="sm"
              disabled={!dirty || save === 'saving' || !onSaveProfile}
              onClick={() => void submit()}
            >
              {save === 'saving'
                ? m.common_saving()
                : m.settings_save_changes()}
            </Button>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title={m.settings_billing()}
        description={m.settings_billing_desc()}
      >
        <BillingSection
          usage={usage}
          usageError={usageError}
          onRetryUsage={onRetryUsage}
          purchases={purchases}
          onCancel={onCancelSubscription}
        />
      </SettingsSection>

      <SettingsSection
        title={m.settings_language()}
        description={m.settings_language_desc()}
      >
        <div className="settings__card">
          <SettingsRow
            label={m.settings_app_language()}
            detail={m.settings_app_language_detail()}
          >
            <SegmentedControl
              aria-label={m.settings_app_language()}
              options={locales.map((locale) => ({
                value: locale,
                label: LOCALE_NAMES[locale],
              }))}
              value={locale}
              onChange={chooseLocale}
            />
          </SettingsRow>
          {unsavedLocale === locale && (
            <p className="settings__note settings__note--error" role="alert">
              {m.settings_language_unsaved()}
            </p>
          )}
        </div>
      </SettingsSection>

      <SettingsSection title={m.settings_appearance()}>
        <div className="settings__card">
          <SettingsRow
            label={m.settings_theme()}
            detail={m.settings_theme_detail()}
          >
            <ThemeToggle />
          </SettingsRow>
        </div>
      </SettingsSection>

      <SettingsSection title={m.settings_session()}>
        <div className="settings__card">
          <SettingsRow
            label={profile?.email ?? m.nav_signed_in()}
            detail={
              profile?.created_at
                ? m.settings_member_since({
                    date: formatDate(profile.created_at),
                  })
                : undefined
            }
          >
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void signOut()}
            >
              {m.account_sign_out()}
            </Button>
          </SettingsRow>
        </div>
      </SettingsSection>

      <SettingsSection title={m.settings_danger_zone()} tone="danger">
        <div className="settings__card settings__card--danger">
          {onExportData && (
            <SettingsRow
              label={m.settings_export_data()}
              detail={m.settings_export_data_detail()}
            >
              <Button
                variant="secondary"
                size="sm"
                loading={exporting === 'working'}
                disabled={exporting === 'working'}
                onClick={() => void exportData()}
              >
                {m.settings_export_download()}
              </Button>
            </SettingsRow>
          )}
          {exporting === 'error' && (
            <p className="settings__note settings__note--error" role="alert">
              {m.settings_export_error()}
            </p>
          )}
          {exporting === 'limited' && (
            <p className="settings__note settings__note--error" role="alert">
              {m.settings_export_limited()}
            </p>
          )}
          <SettingsRow
            label={m.settings_delete_account()}
            detail={m.settings_delete_account_detail()}
          >
            <Button
              variant="danger"
              size="sm"
              disabled={!onDeleteAccount}
              onClick={() => setConfirmDelete(true)}
            >
              {m.settings_delete_account()}
            </Button>
          </SettingsRow>
        </div>
      </SettingsSection>

      {onDeleteAccount && (
        <DeleteAccountDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          email={profile?.email ?? ''}
          signInMethod={signInMethod}
          onDelete={onDeleteAccount}
          onExport={onExportData && (() => void exportData())}
          onFinished={() => void signOut()}
        />
      )}
    </div>
  );
}
