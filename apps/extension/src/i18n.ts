import en from '../public/_locales/en/messages.json';

export type MessageKey = keyof typeof en;

/**
 * The popup's words, from `_locales` through `chrome.i18n` — the browser picks
 * the language, and the store listing uses the same files. English is the
 * fallback when the API is absent (tests) or a key is missing.
 */
export function t(key: MessageKey, substitution?: string): string {
  const fromBrowser = globalThis.chrome?.i18n?.getMessage?.(
    key,
    substitution === undefined ? undefined : [substitution],
  );
  if (fromBrowser) return fromBrowser;
  const message = en[key].message;
  return substitution === undefined
    ? message
    : message.replace(/\$[A-Z]+\$/, substitution);
}
