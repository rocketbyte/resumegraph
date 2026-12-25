import { getLocale } from '../paraglide/runtime.js';
import { activeZone } from './zone.js';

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

/** An instant, in the account's time zone unless the options name another. */
export function formatDate(
  value: Date | string | number,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const zoned = { ...options, timeZone: options.timeZone ?? activeZone() };
  return cached(
    'date',
    zoned,
    () => new Intl.DateTimeFormat(getLocale(), zoned),
  ).format(date);
}

/**
 * A `YYYY-MM-DD` date, which names a day and not an instant: it reads the same
 * in every zone.
 */
export function formatDay(
  day: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  return formatDate(`${day}T12:00:00Z`, { ...options, timeZone: 'UTC' });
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

/**
 * A span of days, "October 18 – 24, 2026", shortened the way the locale does.
 * The two are days carried as local midnights, so no zone is applied to them.
 */
export function formatDateRange(
  from: Date,
  to: Date,
  options: Intl.DateTimeFormatOptions = {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  },
): string {
  return cached(
    'date',
    options,
    () => new Intl.DateTimeFormat(getLocale(), options),
  ).formatRange(from, to);
}
