import { useMemo, useState } from 'react';
import {
  TRANSLATION_LANGUAGES,
  type LanguageCode,
  type LanguageState,
  type ResumeLanguages,
} from '@resumegraph/core';
import { m, useLocale } from '../../i18n/index.js';
import { limitReached } from '../../relativeTime.js';
import type { TranslationFailure } from './useResumeTranslation.js';
// The export menu's frame (`.dl`), imported here rather than assumed loaded.
import { useAccountPrompt } from '../billing/accountPrompt.js';
import { cn } from '@/lib/utils';
import { IconCheck, IconLanguage } from '@tabler/icons-react';
import { Alert } from '@/components/ui/alert';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import { buttonVariants } from '@/components/ui/button';

export interface TranslateMenuProps {
  languages: ResumeLanguages | null;
  switching: LanguageCode | null;
  failure: TranslationFailure | null;
  /** With a `limited` failure: seconds until it may be tried again. */
  retryAfterS?: number;
  /** Translations left; absent while unknown, and null with no monthly limit. */
  remaining?: number | null;
  /** The translations are Free's one-time grant rather than a month's. */
  once?: boolean;
  onOpen?: () => void;
  onSelect: (language: LanguageCode) => void;
  /** The host's button classes, so the trigger matches its neighbours. */
  triggerClassName?: string;
  /** A visible label naming the control ("Language"), when the host shows one. */
  labelledBy?: string;
}

const STATE_LABEL: Record<LanguageState, () => string> = {
  current: m.tr_state_current,
  saved: m.tr_state_saved,
  outdated: m.tr_state_outdated,
};

const HEAD =
  'border-b border-(--color-border) px-(--space-3) pt-(--space-3) pb-(--space-2)';

const GROUP =
  'mx-(--space-2) mt-(--space-2) mb-(--space-1) text-[0.6875rem] font-semibold tracking-[0.04em] text-(--color-text-subtle) uppercase';

/**
 * Switch the resume to another language (#100).
 *
 * Languages the resume has already been in come first, each saying what
 * choosing it costs — current, saved (instant, free) or outdated (translated
 * again because the resume changed) — and every other language follows, which
 * is a new translation. Names are shown in their own language, with the app's
 * name for them beneath, so a reader finds theirs either way.
 */
export function TranslateMenu({
  languages,
  switching,
  failure,
  retryAfterS,
  remaining,
  once,
  onOpen,
  onSelect,
  triggerClassName = buttonVariants({ variant: 'outline' }),
  labelledBy,
}: TranslateMenuProps) {
  const [open, setOpen] = useState(false);
  const requestAccount = useAccountPrompt();
  const locale = useLocale();

  const displayName = useMemo(() => {
    try {
      const names = new Intl.DisplayNames([locale], { type: 'language' });
      return (code: string) => names.of(code) ?? code;
    } catch {
      return (code: string) => code;
    }
  }, [locale]);

  const states = new Map(
    (languages?.versions ?? []).map((v) => [v.language, v.state]),
  );
  const current = languages?.current ?? null;
  const onResume = TRANSLATION_LANGUAGES.filter((l) => states.has(l.code));
  const others = TRANSLATION_LANGUAGES.filter((l) => !states.has(l.code));
  const currentName = TRANSLATION_LANGUAGES.find(
    (l) => l.code === current,
  )?.name;

  const item = (language: (typeof TRANSLATION_LANGUAGES)[number]) => {
    const state = states.get(language.code);
    const busy = switching === language.code;
    return (
      <DropdownMenuRadioItem
        key={language.code}
        value={language.code}
        closeOnClick={false}
        className="w-full justify-between text-left hover:bg-(--color-surface-2)"
        disabled={switching !== null || state === 'current'}
        lang={language.code}
      >
        <span className="grid min-w-0 gap-px">
          <span className="text-[0.8125rem] font-medium">{language.name}</span>
          <span
            className="text-(length:--text-xs) text-(--color-text-subtle)"
            lang={locale}
          >
            {displayName(language.code)}
          </span>
        </span>
        {busy ? (
          <Spinner />
        ) : state ? (
          <span
            className={cn(
              'inline-flex flex-none items-center gap-1 text-[0.6875rem] font-medium text-(--color-text-muted)',
              state === 'current' && 'text-(--color-text)',
              state === 'outdated' && 'text-(--color-warning-ink)',
            )}
            lang={locale}
          >
            {state === 'current' && <IconCheck size={14} />}
            {STATE_LABEL[state]()}
          </span>
        ) : null}
      </DropdownMenuRadioItem>
    );
  };

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        /* A switch in flight keeps the menu open: its row shows the progress. */
        if (!next && switching) return;
        if (next) onOpen?.();
        setOpen(next);
      }}
    >
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className={cn('', triggerClassName)}
            aria-describedby={labelledBy}
          />
        }
      >
        {switching ? <Spinner /> : <IconLanguage size={16} />}
        {currentName ?? m.tr_translate()}
        <span
          className="w-0 h-0 border-t-[length:4px] border-t-[currentColor] border-r-[length:4px] border-r-[transparent] border-l-[length:4px] border-l-[transparent]"
          data-slot="caret"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-80"
        aria-label={m.tr_menu_label()}
      >
        {requestAccount ? (
          /* Without an account, the account is what unlocks it. */
          <>
            <div className={HEAD}>
              <p className="m-0 text-[0.8125rem] font-semibold">
                {m.tr_menu_label()}
              </p>
              <p className="mt-[2px] text-xs/[1.45] text-(--color-text-muted)">
                {m.tr_account_required()}
              </p>
            </div>
            <DropdownMenuItem onClick={requestAccount}>
              {m.gate_create_account()}
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <div className={HEAD}>
              <p className="m-0 text-[0.8125rem] font-semibold">
                {m.tr_menu_label()}
              </p>
              <p className="mt-[2px] text-xs/[1.45] text-(--color-text-muted)">
                {remaining === undefined
                  ? m.tr_hint()
                  : remaining === null
                    ? m.tr_hint_unlimited()
                    : once
                      ? m.tr_hint_remaining_free({ count: remaining })
                      : m.tr_hint_remaining({ count: remaining })}
              </p>
            </div>

            {failure && (
              <Alert
                variant={
                  failure === 'quota' || failure === 'limited'
                    ? 'warning'
                    : 'destructive'
                }
                className="mx-(--space-2) mt-(--space-2)"
              >
                {failure === 'quota'
                  ? m.tr_err_quota()
                  : failure === 'limited'
                    ? limitReached('translation', retryAfterS)
                    : failure === 'busy'
                      ? m.tr_err_busy()
                      : m.tr_err_failed()}
              </Alert>
            )}

            <DropdownMenuRadioGroup
              value={current}
              onValueChange={(code) => onSelect(code as LanguageCode)}
              className="max-h-[min(22rem,60vh)] overflow-y-auto p-(--space-1)"
            >
              {onResume.length > 0 && (
                <>
                  <p className={GROUP}>{m.tr_group_resume()}</p>
                  {onResume.map(item)}
                  <p className={GROUP}>{m.tr_group_other()}</p>
                </>
              )}
              {others.map(item)}
            </DropdownMenuRadioGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
