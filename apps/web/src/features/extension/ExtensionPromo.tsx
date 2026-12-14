import { CHROME_EXTENSION_URL } from '@resumegraph/core';
import { IconPuzzle } from '@tabler/icons-react';
import { m } from '../../i18n/index.js';
import { getLocale } from '../../paraglide/runtime.js';

/** Whether this browser can install from the Chrome Web Store. */
export function inChromium(): boolean {
  const nav = globalThis.navigator as
    | (Navigator & { userAgentData?: { brands?: { brand: string }[] } })
    | undefined;
  return (
    nav?.userAgentData?.brands?.some((b) => b.brand === 'Chromium') ?? false
  );
}

/**
 * Whether an installed extension can already talk to this page: Chrome exposes
 * `chrome.runtime` to a page only when an installed extension lists the page's
 * origin, which ours does.
 */
export function extensionInstalled(): boolean {
  return Boolean(
    (globalThis as { chrome?: { runtime?: { sendMessage?: unknown } } }).chrome
      ?.runtime?.sendMessage,
  );
}

/** The store page, in Spanish for a Spanish reader. */
export function extensionStoreUrl(): string {
  return getLocale() === 'es'
    ? `${CHROME_EXTENSION_URL}?hl=es`
    : CHROME_EXTENSION_URL;
}

/**
 * A quiet link to the Chrome extension, in Chromium browsers only (the store
 * cannot install it anywhere else), and hidden once it is installed.
 */
export function ExtensionPromo() {
  if (!inChromium() || extensionInstalled()) return null;
  return (
    <a
      href={extensionStoreUrl()}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-(--color-accent) underline-offset-3 hover:underline"
    >
      <IconPuzzle className="size-4" aria-hidden="true" />
      {m.ext_promo_link()}
    </a>
  );
}
