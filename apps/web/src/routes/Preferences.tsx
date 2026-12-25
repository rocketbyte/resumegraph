import type { Icon as TablerIcon } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import {
  planDetails,
  profileDisplayName,
  type AccountDeletionResponse,
  type PurchaseView,
  type UpdateProfileRequest,
  type UsageView,
  type UserProfile,
} from '@resumegraph/core';
import { BillingSection } from './BillingSection.js';
import {
  SETTINGS_CARD,
  SETTINGS_CARD_DANGER,
  SETTINGS_CARD_ROWS,
  SettingsRow,
  SettingsSection,
} from './SettingsSection.js';
import { signOut as realSignOut, type SignInMethod } from '../auth.js';
import { TooManyAttemptsError } from '../api.js';
import { DeleteAccountDialog } from './DeleteAccountDialog.js';
import { GoogleCalendarRow } from '../features/google-calendar/GoogleCalendarRow.js';
import { TimeZoneRow } from '../features/time-zone/TimeZoneRow.js';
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
import {
  IconCreditCard,
  IconDownload,
  IconLock,
  IconLogout,
  IconPalette,
  IconUser,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { initials } from '@/lib/initials';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ThemeToggle } from '@/components/ThemeToggle';
import { PAGE, PAGE_HEAD, PAGE_LEDE, PAGE_TITLE } from '@/components/page';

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

/** The page's topics, in order — the section list and the anchors share it. */
const TOPICS: { id: string; icon: TablerIcon; title: () => string }[] = [
  { id: 'settings-profile', icon: IconUser, title: () => m.settings_profile() },
  {
    id: 'settings-billing',
    icon: IconCreditCard,
    title: () => m.settings_billing(),
  },
  {
    id: 'settings-preferences',
    icon: IconPalette,
    title: () => m.settings_preferences(),
  },
  { id: 'settings-data', icon: IconLock, title: () => m.settings_data() },
];

function jumpTo(id: string) {
  document
    .getElementById(id)
    ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
}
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

  const name = profileDisplayName(profile, m.account_fallback_name());
  const plan = usage ? planDetails(usage.plan) : null;

  return (
    <div data-slot="page" className={PAGE}>
      <header className={PAGE_HEAD}>
        <div>
          <h1 className={PAGE_TITLE}>{m.settings_title()}</h1>
          <p className={PAGE_LEDE}>{m.settings_lede()}</p>
        </div>
      </header>

      {/* Who this is, at a glance, with the way out beside it. */}
      <div className="flex flex-wrap items-center gap-(--space-4) rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-5)">
        <Avatar className="size-14 text-xl">
          <AvatarFallback>{initials(profile?.email || name)}</AvatarFallback>
        </Avatar>
        <div className="grid min-w-[12rem] flex-1 gap-(--space-1)">
          <p className="flex flex-wrap items-center gap-(--space-2) text-(length:--text-lg) font-bold tracking-(--tracking-snug)">
            {name}
            {plan && <Badge>{plan.name}</Badge>}
          </p>
          <p className="text-(length:--text-sm) wrap-anywhere text-(--color-text-muted)">
            {profile?.email ?? m.nav_signed_in()}
            {profile?.created_at && (
              <>
                <span aria-hidden="true"> · </span>
                {m.settings_member_since({
                  date: formatDate(profile.created_at),
                })}
              </>
            )}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void signOut()}>
          <IconLogout size={16} />
          {m.account_sign_out()}
        </Button>
      </div>

      <div className="grid grid-cols-[13rem_minmax(0,1fr)] items-start gap-(--space-6) max-[60rem]:grid-cols-1 max-[60rem]:gap-(--space-4)">
        <nav
          className="sticky top-(--space-4) grid gap-[2px] max-[60rem]:static max-[60rem]:flex max-[60rem]:flex-wrap max-[60rem]:gap-(--space-2)"
          aria-label={m.settings_nav()}
        >
          {TOPICS.map((topic) => (
            <button
              key={topic.id}
              type="button"
              className="flex cursor-pointer items-center gap-(--space-3) rounded-(--radius-md) bg-transparent px-[12px] py-[9px] text-left text-(length:--text-sm) font-medium text-(--color-text-muted) transition-[background-color,color] duration-(--dur-fast) ease-(--ease-out) hover:bg-(--color-surface) hover:text-(--color-text) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-accent) max-[60rem]:flex-none max-[60rem]:rounded-(--radius-full) max-[60rem]:border max-[60rem]:border-(--color-border) max-[60rem]:bg-(--color-surface)"
              onClick={() => jumpTo(topic.id)}
            >
              <topic.icon size={16} />
              {topic.title()}
            </button>
          ))}
        </nav>

        <div className="grid min-w-0 gap-(--space-6)">
          <SettingsSection
            id="settings-profile"
            icon={IconUser}
            title={m.settings_profile()}
            description={m.settings_profile_desc()}
          >
            <div className={SETTINGS_CARD}>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-(--space-4)">
                <Field>
                  <FieldLabel>{m.settings_first_name()}</FieldLabel>
                  <Input
                    value={first}
                    autoComplete="given-name"
                    onChange={(e) => {
                      setFirst(e.target.value);
                      setSave('idle');
                    }}
                  />
                </Field>
                <Field>
                  <FieldLabel>{m.settings_last_name()}</FieldLabel>
                  <Input
                    value={last}
                    autoComplete="family-name"
                    onChange={(e) => {
                      setLast(e.target.value);
                      setSave('idle');
                    }}
                  />
                </Field>
                {/* Shown, not editable: the address is the sign-in identity, and
                    changing it is an authentication operation, not a profile write. */}
                <div className="col-span-full">
                  <Field>
                    <FieldLabel>{m.settings_email()}</FieldLabel>
                    <Input value={profile?.email ?? ''} readOnly disabled />
                    <FieldDescription>
                      {m.settings_email_hint()}
                    </FieldDescription>
                  </Field>
                </div>
              </div>

              <div className="-mx-(--space-5) -mb-(--space-5) flex flex-wrap items-center justify-end gap-(--space-3) rounded-b-(--radius-xl) border-t border-(--color-border) bg-(--color-canvas-sunken) px-(--space-5) py-(--space-3)">
                {save === 'saved' && (
                  <p
                    className="mr-auto text-(length:--text-sm) text-(--color-text-muted)"
                    role="status"
                  >
                    {m.settings_profile_saved()}
                  </p>
                )}
                {save === 'error' && (
                  <p
                    className="mr-auto text-(length:--text-sm) text-(--color-danger)"
                    role="alert"
                  >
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
            id="settings-billing"
            icon={IconCreditCard}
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
            id="settings-preferences"
            icon={IconPalette}
            title={m.settings_preferences()}
            description={m.settings_preferences_desc()}
          >
            <div className={SETTINGS_CARD_ROWS}>
              <SettingsRow
                label={m.settings_app_language()}
                detail={m.settings_app_language_detail()}
              >
                <ToggleGroup
                  variant="segmented"
                  aria-label={m.settings_app_language()}
                  value={[locale]}
                  onValueChange={(next) => {
                    if (next[0]) chooseLocale(next[0] as typeof locale);
                  }}
                >
                  {locales.map((option) => (
                    <ToggleGroupItem key={option} value={option}>
                      {LOCALE_NAMES[option]}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </SettingsRow>
              {unsavedLocale === locale && (
                <p
                  className="mr-auto text-(length:--text-sm) text-(--color-danger)"
                  role="alert"
                >
                  {m.settings_language_unsaved()}
                </p>
              )}
              <TimeZoneRow profile={profile} onSaveProfile={onSaveProfile} />
              <SettingsRow
                label={m.settings_theme()}
                detail={m.settings_theme_detail()}
              >
                <ThemeToggle />
              </SettingsRow>
              <GoogleCalendarRow />
            </div>
          </SettingsSection>

          <SettingsSection
            id="settings-data"
            icon={IconLock}
            title={m.settings_data()}
            description={m.settings_data_desc()}
          >
            <div className={SETTINGS_CARD_ROWS}>
              {onExportData && (
                <SettingsRow
                  label={m.settings_export_data()}
                  detail={m.settings_export_data_detail()}
                >
                  <Button
                    variant="outline"
                    size="sm"
                    loading={exporting === 'working'}
                    disabled={exporting === 'working'}
                    onClick={() => void exportData()}
                  >
                    <IconDownload size={16} />
                    {m.settings_export_download()}
                  </Button>
                </SettingsRow>
              )}
              {exporting === 'error' && (
                <p
                  className="mr-auto text-(length:--text-sm) text-(--color-danger)"
                  role="alert"
                >
                  {m.settings_export_error()}
                </p>
              )}
              {exporting === 'limited' && (
                <p
                  className="mr-auto text-(length:--text-sm) text-(--color-danger)"
                  role="alert"
                >
                  {m.settings_export_limited()}
                </p>
              )}
            </div>
            <div className={SETTINGS_CARD_DANGER}>
              <SettingsRow
                label={m.settings_delete_account()}
                detail={m.settings_delete_account_detail()}
              >
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={!onDeleteAccount}
                  onClick={() => setConfirmDelete(true)}
                >
                  {m.settings_delete_account()}
                </Button>
              </SettingsRow>
            </div>
          </SettingsSection>
        </div>
      </div>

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
