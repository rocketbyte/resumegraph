import { useSyncExternalStore } from 'react';
import {
  DEFAULT_TIME_ZONE,
  isValidTimeZone,
  zonedDateTime,
} from '@resumegraph/core';

/*
 * The account's time zone, held here as the language is in `locale.tsx`: the
 * shell sets it from the profile, and every screen reads it from this one place
 * (`account-time-zone`). The device's own zone is read only to offer it.
 */

const DEVICE_KEY = 'rg.zone';

function readRemembered(): string | undefined {
  try {
    const zone = localStorage.getItem(DEVICE_KEY);
    return zone && isValidTimeZone(zone) ? zone : undefined;
  } catch {
    return undefined;
  }
}

let active: string = readRemembered() ?? DEFAULT_TIME_ZONE;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The zone every time is shown and entered in. */
export function activeZone(): string {
  return active;
}

export function setActiveZone(zone: string): void {
  /* A zone newer than this browser's data would break every formatted time. */
  if (!isValidTimeZone(zone)) return;
  try {
    localStorage.setItem(DEVICE_KEY, zone);
  } catch {
    /* Storage unavailable: the next visit waits for the profile. */
  }
  if (zone === active) return;
  active = zone;
  listeners.forEach((listener) => listener());
}

/**
 * Whether this device already knows the account's zone. When it does not, the
 * shell waits for the profile rather than draw times that would then move.
 */
export function hasRememberedZone(): boolean {
  return readRemembered() !== undefined;
}

/** The active zone, re-rendering its reader when it changes. */
export function useActiveZone(): string {
  return useSyncExternalStore(subscribe, activeZone, activeZone);
}

/** The zone this browser is in. */
export function deviceZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Today's date in the active zone, as `YYYY-MM-DD`. */
export function todayKey(now: Date = new Date()): string {
  return zonedDateTime(now, active).date;
}
