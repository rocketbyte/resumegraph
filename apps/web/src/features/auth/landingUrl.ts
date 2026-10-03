import type { Locale } from '../../i18n/index.js';

/** The marketing site; overridden per deploy by `VITE_MARKETING_URL`. */
const MARKETING_URL = (
  (import.meta.env.VITE_MARKETING_URL as string | undefined) ||
  'https://resumegraph.io'
).replace(/\/+$/, '');

/** The privacy policy and the terms, in the reader's language. */
export function legalUrls(locale: Locale): { privacy: string; terms: string } {
  return locale === 'es'
    ? {
        privacy: `${MARKETING_URL}/es/privacidad`,
        terms: `${MARKETING_URL}/es/terminos`,
      }
    : { privacy: `${MARKETING_URL}/privacy`, terms: `${MARKETING_URL}/terms` };
}

/** The landing page in the reader's language: `/` or `/es`. */
export function landingUrl(locale: Locale): string {
  return `${MARKETING_URL}${locale === 'es' ? '/es' : '/'}`;
}
