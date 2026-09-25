import { getLocale } from '../paraglide/runtime.js';

/*
 * Formatting in the active language, through the platform's `Intl`.
 *
 * Formatters are costly to build and cheap to reuse, so each is built once per
 * locale and options, and kept.
 */

const cache = new Map<string, unknown>();

function cached<T>(kind: string, options: object, build: () => T): T {
  const key = `${kind}|${getLocale()}|${JSON.stringify(options)}`;
  let formatter = cache.get(key) as T | undefined;
  if (!formatter) {
    formatter = build();
    cache.set(key, formatter);
  }
  return formatter;
}

export function formatDate(
  value: Date | string | number,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return cached(
    'date',
    options,
    () => new Intl.DateTimeFormat(getLocale(), options),
  ).format(date);
}

export function formatNumber(
  value: number,
  options: Intl.NumberFormatOptions = {},
): string {
  return cached(
    'number',
    options,
    () => new Intl.NumberFormat(getLocale(), options),
  ).format(value);
}

export function formatCurrency(
  value: number,
  currency: string,
  options: Intl.NumberFormatOptions = {},
): string {
  return formatNumber(value, { style: 'currency', currency, ...options });
}
