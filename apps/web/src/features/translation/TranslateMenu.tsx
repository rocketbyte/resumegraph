import { useMemo, useState } from 'react';
import {
  TRANSLATION_LANGUAGES,
  type LanguageCode,
  type LanguageState,
  type ResumeLanguages,
} from '@resumegraph/core';
import { m, useLocale } from '../../i18n/index.js';
import type { TranslationFailure } from './useResumeTranslation.js';
// The export menu's frame (`.dl`), imported here rather than assumed loaded.
import '../template/controls.css';
import './translate-menu.css';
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
  /** Translations left; absent while unknown. */
  remaining?: number;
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

/**
 * Switch the resume to another language (#100).
 *
 * Languages the resume has already been in come first, each saying what
 * choosing it costs — current, saved (instant, free) or outdated (translated
 * again because the resume changed) — and every other language follows, which
 * costs one translation. Names are shown in their own language, with the app's
 * name for them beneath, so a reader finds theirs either way.
 */
export function TranslateMenu({
  languages,
  switching,
  failure,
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
        className={cn('tr__item', state && `tr__item--${state}`)}
        disabled={switching !== null || state === 'current'}
        lang={language.code}
      >
        <span className="tr__names">
          <span className="tr__native">{language.name}</span>
          <span className="tr__local" lang={locale}>
            {displayName(language.code)}
          </span>
        </span>
        {busy ? (
          <Spinner />
        ) : state ? (
          <span className={`tr__state tr__state--${state}`} lang={locale}>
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
            className={cn('dl__trigger', triggerClassName)}
            aria-describedby={labelledBy}
          />
        }
      >
        {switching ? <Spinner /> : <IconLanguage size={16} />}
        {currentName ?? m.tr_translate()}
        <span className="dl__caret" aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="tr__menu w-80"
        aria-label={m.tr_menu_label()}
      >
        {requestAccount ? (
          /* Without an account, the account is what unlocks it. */
          <>
            <div className="tr__head">
              <p className="tr__title">{m.tr_menu_label()}</p>
              <p className="tr__hint">{m.tr_account_required()}</p>
            </div>
            <DropdownMenuItem onClick={requestAccount}>
              {m.gate_create_account()}
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <div className="tr__head">
              <p className="tr__title">{m.tr_menu_label()}</p>
              <p className="tr__hint">
                {remaining === undefined
                  ? m.tr_hint()
                  : once
                    ? m.tr_hint_remaining_free({ count: remaining })
                    : m.tr_hint_remaining({ count: remaining })}
              </p>
            </div>

            {failure && (
              <Alert
                variant={failure === 'quota' ? 'warning' : 'destructive'}
                className="tr__alert"
              >
                {failure === 'quota'
                  ? m.tr_err_quota()
                  : failure === 'busy'
                    ? m.tr_err_busy()
                    : m.tr_err_failed()}
              </Alert>
            )}

            <DropdownMenuRadioGroup
              value={current}
              onValueChange={(code) => onSelect(code as LanguageCode)}
              className="tr__list"
            >
              {onResume.length > 0 && (
                <>
                  <p className="tr__group">{m.tr_group_resume()}</p>
                  {onResume.map(item)}
                  <p className="tr__group">{m.tr_group_other()}</p>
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
