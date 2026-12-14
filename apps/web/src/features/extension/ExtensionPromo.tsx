import { CHROME_EXTENSION_URL } from '@resumegraph/core';
import { IconPuzzle } from '@tabler/icons-react';
import { m } from '../../i18n/index.js';
import { getLocale } from '../../paraglide/runtime.js';

/**
 * A quiet link to the Chrome extension, in Chromium browsers only (the store
 * cannot install it anywhere else). Hidden once this page can already talk to
 * an extension: Chrome exposes `chrome.runtime` to a page only when an
 * installed extension lists the page's origin, which ours does.
 */
export function ExtensionPromo() {
  const nav = globalThis.navigator as
    | (Navigator & { userAgentData?: { brands?: { brand: string }[] } })
    | undefined;
  const chromium =
    nav?.userAgentData?.brands?.some((b) => b.brand === 'Chromium') ?? false;
  const installed = Boolean(
    (globalThis as { chrome?: { runtime?: { sendMessage?: unknown } } }).chrome
      ?.runtime?.sendMessage,
  );
  if (!chromium || installed) return null;
  const href =
    getLocale() === 'es'
      ? `${CHROME_EXTENSION_URL}?hl=es`
      : CHROME_EXTENSION_URL;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-(--color-accent) hover:underline underline-offset-3"
    >
      <IconPuzzle className="size-4" aria-hidden="true" />
      {m.ext_promo_link()}
    </a>
  );
}
