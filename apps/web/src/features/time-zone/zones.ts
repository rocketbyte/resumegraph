import { instantToZonedParts } from '@resumegraph/core';
import { getLocale } from '../../paraglide/runtime.js';
import { zoneCity } from '../interviews/rounds.js';

/** How far a zone's clocks are from UTC at an instant, in minutes east. */
export function offsetMinutes(zone: string, at: Date = new Date()): number {
  const p = instantToZonedParts(at, zone);
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((wall - at.getTime()) / 60_000);
}

/** "UTC−4", "UTC+5:30", "UTC". */
export function offsetLabel(zone: string, at: Date = new Date()): string {
  const minutes = offsetMinutes(zone, at);
  if (minutes === 0) return 'UTC';
  const abs = Math.abs(minutes);
  const rest = abs % 60;
  return `UTC${minutes < 0 ? '−' : '+'}${Math.floor(abs / 60)}${
    rest ? `:${String(rest).padStart(2, '0')}` : ''
  }`;
}

const names = new Map<string, string>();

/** The zone's own name in the reader's language: "Atlantic Standard Time". */
export function zoneName(zone: string): string {
  const key = `${getLocale()}|${zone}`;
  let name = names.get(key);
  if (name === undefined) {
    name =
      new Intl.DateTimeFormat(getLocale(), {
        timeZone: zone,
        timeZoneName: 'long',
      })
        .formatToParts(new Date())
        .find((part) => part.type === 'timeZoneName')?.value ?? zone;
    names.set(key, name);
  }
  return name;
}

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[_/]+/g, ' ')
    .toLocaleLowerCase()
    .trim();

/** Whether a search for a city or a name finds this zone. */
export function zoneMatches(zone: string, query: string): boolean {
  const wanted = fold(query);
  return (
    !wanted ||
    fold(zone).includes(wanted) ||
    fold(zoneCity(zone)).includes(wanted) ||
    fold(zoneName(zone)).includes(wanted)
  );
}
