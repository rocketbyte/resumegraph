/**
 * Wall-clock time in an IANA zone, converted to and from instants with `Intl`
 * alone (`interview-schedule`, #126). Framework-free: no date library, because
 * the only questions asked are "what instant is 10:00 in Chicago on this day"
 * and "what does this instant read as there".
 */

export interface ZonedParts {
  year: number;
  /** 1–12. */
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone || timeZone.length > 64) return false;
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
}

export function instantToZonedParts(
  instant: Date,
  timeZone: string,
): ZonedParts {
  const parts: Record<string, number> = {};
  for (const p of formatterFor(timeZone).formatToParts(instant)) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value);
  }
  return {
    year: parts['year'] as number,
    month: parts['month'] as number,
    day: parts['day'] as number,
    hour: parts['hour'] as number,
    minute: parts['minute'] as number,
    second: parts['second'] as number,
  };
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** The zone's offset from UTC at an instant, in milliseconds (east positive). */
function offsetAt(ms: number, timeZone: string): number {
  const p = instantToZonedParts(new Date(ms), timeZone);
  const asUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second,
  );
  return asUtc - Math.floor(ms / 1000) * 1000;
}

export interface ZonedInstant {
  instant: Date;
  /** The wall time did not exist (a daylight-saving gap) and was moved forward. */
  adjusted: boolean;
}

/**
 * The instant a wall-clock time names in a zone. A time skipped by a
 * daylight-saving change moves to the moment the clocks jumped to (02:30 on a
 * 02:00→03:00 night is 03:00) and says so; a time that happens twice takes the
 * earlier offset, the first occurrence.
 *
 * @param date `YYYY-MM-DD`
 * @param time `HH:MM`
 */
export function zonedWallTimeToInstant(
  date: string,
  time: string,
  timeZone: string,
): ZonedInstant {
  const [y, mo, d] = date.split('-').map(Number) as [number, number, number];
  const [h, mi] = time.split(':').map(Number) as [number, number];
  const wall = Date.UTC(y, mo - 1, d, h, mi);

  const before = offsetAt(wall - 12 * HOUR, timeZone);
  const after = offsetAt(wall + 12 * HOUR, timeZone);
  const matches = [...new Set([before, after])]
    .map((offset) => wall - offset)
    .filter((t) => offsetAt(t, timeZone) === wall - t)
    .sort((a, b) => a - b);
  if (matches.length > 0) {
    return { instant: new Date(matches[0] as number), adjusted: false };
  }

  /* In the gap: find the instant the offset changed, to the minute. */
  let lo = wall - before - 12 * HOUR;
  let hi = wall - after + 12 * HOUR;
  while (hi - lo > MINUTE) {
    const mid = lo + Math.floor((hi - lo) / 2 / MINUTE) * MINUTE;
    if (offsetAt(mid, timeZone) === before) lo = mid;
    else hi = mid;
  }
  return { instant: new Date(hi), adjusted: true };
}

/** `YYYY-MM-DD` and `HH:MM` for an instant as it reads in a zone. */
export function zonedDateTime(
  instant: Date,
  timeZone: string,
): { date: string; time: string } {
  const p = instantToZonedParts(instant, timeZone);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    date: `${p.year}-${pad(p.month)}-${pad(p.day)}`,
    time: `${pad(p.hour)}:${pad(p.minute)}`,
  };
}
