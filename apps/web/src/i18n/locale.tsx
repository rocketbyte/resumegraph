import { useSyncExternalStore } from 'react';
import {
  defineCustomClientStrategy,
  getLocale,
  isLocale,
  locales,
  setLocale,
  type Locale,
} from '../paraglide/runtime.js';

export type { Locale };
export { locales };

const DEVICE_KEY = 'rg.locale';

/*
 * This device's remembered language, read and written defensively.
 *
 * Paraglide's own `localStorage` strategy touches storage unguarded, and
 * storage throws in some private windows and with site data blocked — which
 * would crash the app while it is working out what language to start in. Here
 * a refusal simply means nothing is remembered; the session's choice still
 * holds through the `globalVariable` strategy ahead of this one.
 */
function readDeviceLocale(): string | undefined {
  try {
    return localStorage.getItem(DEVICE_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

function rememberOnDevice(locale: string): void {
  try {
    localStorage.setItem(DEVICE_KEY, locale);
  } catch {
    /* Storage unavailable: the choice lasts this session only. */
  }
}

/*
 * Read-only as far as Paraglide is concerned. Its first `getLocale()` writes the
 * locale it just resolved back through every strategy, which would store the
 * browser's guess on a first visit and make this device look like it already
 * knew the account's language. Only `switchTo` and `adoptAccountLocale` write.
 */
defineCustomClientStrategy('custom-device', {
  getLocale: readDeviceLocale,
  setLocale: () => undefined,
});

/**
 * Whether this device already knows which language to start in. When it does
 * not — a first visit here — the language on screen is only the browser's
 * guess, and the account may have a different one.
 */
export function hasRememberedLocale(): boolean {
  return isLocale(readDeviceLocale());
}

/** Each language named in itself, as a person looking for theirs reads it. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
};

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const notify = () => listeners.forEach((listener) => listener());

/*
 * A language chosen here that the account did not accept. Kept outside React
 * because the answer can arrive after the screen that asked has gone.
 */
let unsavedLocale: Locale | null = null;
const readUnsaved = () => unsavedLocale;

/** Record whether the language on screen failed to reach the account. */
export function markLocaleUnsaved(locale: Locale | null): void {
  if (unsavedLocale === locale) return;
  unsavedLocale = locale;
  notify();
}

/** The language the account failed to save, if any. */
export function useUnsavedLocale(): Locale | null {
  return useSyncExternalStore(subscribe, readUnsaved, readUnsaved);
}

/** The active language, re-rendering its reader when it changes. */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getLocale, getLocale);
}

/** Mark the document with the active language, for assistive technology and hyphenation. */
export function applyDocumentLanguage(locale: Locale = getLocale()): void {
  document.documentElement.lang = locale;
}

/**
 * Switch the app's language, immediately and without a reload.
 *
 * The choice is remembered on this device (the `custom-device` strategy), so
 * the next visit starts in it before anything renders; the
 * account's saved choice is applied separately, once the profile loads.
 */
export function changeLocale(next: string): void {
  chosenThisSession = true;
  switchTo(next);
}

/*
 * Whether the candidate chose a language during this session. The account's
 * saved language is adopted once, when the profile first loads, and never over
 * a choice made here — otherwise a profile read that raced the save could flip
 * the app back to the language they had just left.
 */
let chosenThisSession = false;

/**
 * Apply the account's saved language, unless this session already chose one.
 * A new device starts in the language the account uses everywhere else, and
 * remembers it so the next visit starts in it before anything renders.
 *
 * Returns the language the account should be saved with: the one chosen this
 * session (on the sign-in page, before there was an account to save it to),
 * or — for an account that has none yet — the one detected from this device.
 */
export function adoptAccountLocale(locale: string | undefined): Locale | null {
  if (!chosenThisSession && isLocale(locale)) switchTo(locale);
  const current = getLocale();
  rememberOnDevice(current);
  return locale === current ? null : current;
}

/**
 * Adopt the language the address names, then take it out of the address.
 *
 * Every link from the marketing site carries `?lang=` — the language the
 * visitor was reading — so somebody who browsed the Spanish site lands on a
 * Spanish sign-in page whatever their browser says. It counts as their choice:
 * remembered on this device, and taken by the account rather than overridden by
 * it. An unknown value is dropped and changes nothing.
 *
 * Run before anything renders, so the first paint is already in that language.
 */
export function adoptUrlLocale(): void {
  const url = new URL(window.location.href);
  const requested = url.searchParams.get('lang');
  if (requested === null) return;
  url.searchParams.delete('lang');
  window.history.replaceState(
    window.history.state,
    '',
    `${url.pathname}${url.search}${url.hash}`,
  );
  if (isLocale(requested)) changeLocale(requested);
}

function switchTo(next: string): void {
  if (!isLocale(next) || next === getLocale()) return;
  setLocale(next, { reload: false });
  rememberOnDevice(next);
  applyDocumentLanguage(next);
  notify();
}
