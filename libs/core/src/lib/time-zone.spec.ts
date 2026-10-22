import { describe, expect, it } from 'vitest';
import {
  isValidTimeZone,
  zonedDateTime,
  zonedWallTimeToInstant,
} from './time-zone.js';

const at = (date: string, time: string, zone: string) =>
  zonedWallTimeToInstant(date, time, zone);

describe('zonedWallTimeToInstant', () => {
  it('reads an ordinary time in its zone', () => {
    expect(at('2026-10-20', '10:00', 'America/Chicago')).toEqual({
      instant: new Date('2026-10-20T15:00:00.000Z'),
      adjusted: false,
    });
    expect(at('2026-01-20', '10:00', 'Europe/Berlin').instant).toEqual(
      new Date('2026-01-20T09:00:00.000Z'),
    );
  });

  it('moves a time in the spring gap to when the clocks jumped, and says so', () => {
    expect(at('2026-03-08', '02:30', 'America/Chicago')).toEqual({
      instant: new Date('2026-03-08T08:00:00.000Z'),
      adjusted: true,
    });
    const berlin = at('2026-03-29', '02:30', 'Europe/Berlin');
    expect(berlin.adjusted).toBe(true);
    expect(zonedDateTime(berlin.instant, 'Europe/Berlin').time).toBe('03:00');
  });

  it('takes the earlier offset for a time that happens twice in autumn', () => {
    expect(at('2026-11-01', '01:30', 'America/Chicago')).toEqual({
      instant: new Date('2026-11-01T06:30:00.000Z'),
      adjusted: false,
    });
    expect(at('2026-10-25', '02:30', 'Europe/Berlin').instant).toEqual(
      new Date('2026-10-25T00:30:00.000Z'),
    );
  });

  it('handles a half-hour zone', () => {
    expect(at('2026-06-01', '09:00', 'Asia/Kolkata').instant).toEqual(
      new Date('2026-06-01T03:30:00.000Z'),
    );
  });
});

describe('time zones', () => {
  it('knows an IANA zone from a made-up one', () => {
    expect(isValidTimeZone('America/Chicago')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
  });

  it('reads an instant as the wall time of another zone', () => {
    const instant = new Date('2026-10-20T15:00:00.000Z');
    expect(zonedDateTime(instant, 'Europe/Berlin')).toEqual({
      date: '2026-10-20',
      time: '17:00',
    });
  });
});
