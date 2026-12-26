import { m } from './paraglide/messages.js';
import { getLocale } from './paraglide/runtime.js';

/**
 * "4 minutes ago" — a timestamp said the way someone reads it.
 *
 * A candidate holding eleven resumes is asking which one is current, and an
 * absolute date makes them do the subtraction. `Intl.RelativeTimeFormat` does
 * the wording, including the locale's own irregular cases ("yesterday"), so
 * nothing here hand-rolls a table of English plurals.
 */

/** Largest unit first: the first one the elapsed time fills is the one used. */
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60 * 1000],
  ['month', 30 * 24 * 60 * 60 * 1000],
  ['week', 7 * 24 * 60 * 60 * 1000],
  ['day', 24 * 60 * 60 * 1000],
  ['hour', 60 * 60 * 1000],
  ['minute', 60 * 1000],
];

/** Under this, nothing useful can be said beyond "it just happened". */
const JUST_NOW_MS = 45 * 1000;

const formatters = new Map<string, Intl.RelativeTimeFormat>();
function formatterFor(locale: string): Intl.RelativeTimeFormat {
  let format = formatters.get(locale);
  if (!format) {
    format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    formatters.set(locale, format);
  }
  return format;
}

/**
 * Formats an ISO timestamp as elapsed time, or `null` when it is missing or
 * unparseable — the caller omits the phrase rather than printing "Invalid Date".
 *
 * A timestamp in the FUTURE is reported as "just now" rather than "in 3
 * seconds". The only way a resume is edited in the future is a clock disagreeing
 * with the server's by a few seconds, and "in 3 seconds" reads as a bug in a
 * place where the fact itself does not matter.
 */
export function relativeTime(
  iso: string | undefined,
  now: Date = new Date(),
): string | null {
  if (!iso) return null;
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return null;

  const elapsed = now.getTime() - at;
  if (elapsed < JUST_NOW_MS) return m.time_just_now();

  const format = formatterFor(getLocale());
  for (const [unit, ms] of UNITS) {
    if (elapsed >= ms) return format.format(-Math.floor(elapsed / ms), unit);
  }
  return m.time_just_now();
}

/**
 * How long until something may be tried again: "in 3 hours", "dentro de 20
 * minutos". Rounded up, so a reader who waits that long is never too early.
 */
export function timeUntil(seconds: number): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  const format = formatterFor(getLocale());
  return minutes < 60
    ? format.format(minutes, 'minute')
    : format.format(Math.ceil(minutes / 60), 'hour');
}

/** A safety limit's refusal: when to try again, and never something to buy. */
export function limitReached(retryAfterS?: number): string {
  return retryAfterS
    ? m.limit_reached_until({ when: timeUntil(retryAfterS) })
    : m.limit_reached();
}
