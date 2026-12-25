import {
  roundEndsAt,
  type InterviewRoundPatch,
  type NewInterviewRound,
  zonedDateTime,
  type InterviewFormat,
  type InterviewKind,
  type InterviewRoundView,
} from '@resumegraph/core';
import { ApplicationConflictError, type ApplicationClient } from '../../api.js';
import { activeZone, deviceZone, formatDate, m } from '../../i18n/index.js';
import { getLocale } from '../../paraglide/runtime.js';

export const kindLabel = (kind: InterviewKind): string =>
  ({
    recruiter_call: m.round_kind_recruiter_call,
    phone_screen: m.round_kind_phone_screen,
    technical: m.round_kind_technical,
    behavioral: m.round_kind_behavioral,
    case_study: m.round_kind_case_study,
    take_home: m.round_kind_take_home,
    panel: m.round_kind_panel,
    onsite: m.round_kind_onsite,
    final: m.round_kind_final,
    other: m.round_kind_other,
  })[kind]();

/** A round's name on the schedule: its own, or its kind. */
export const roundName = (round: {
  round_title?: string;
  kind: InterviewKind;
}): string => round.round_title || kindLabel(round.kind);

export const formatLabel = (format: InterviewFormat): string =>
  ({
    video: m.round_format_video,
    phone: m.round_format_phone,
    in_person: m.round_format_in_person,
  })[format]();

/** Every IANA zone the platform knows, for the zone field. */
export function knownZones(): string[] {
  /*
   * The platform's list names canonical zones only: "UTC" — what a browser set
   * to UTC reports as its own zone — is not in it. Without it, a default zone
   * taken from such a browser would fail the form's check and nothing could be
   * scheduled. The server accepts any zone the platform can format.
   */
  const own = [activeZone(), deviceZone(), 'UTC'];
  try {
    const listed = Intl.supportedValuesOf('timeZone');
    return [...new Set([...listed, ...own])];
  } catch {
    return [...new Set(own)];
  }
}

/* Cities the platform's zone list still names as they used to be. */
const RENAMED_CITIES: Record<string, string> = {
  Calcutta: 'Kolkata',
  Faeroe: 'Faroe',
  Godthab: 'Nuuk',
  Katmandu: 'Kathmandu',
  Kiev: 'Kyiv',
  Rangoon: 'Yangon',
  Saigon: 'Ho Chi Minh',
};

/** A zone's city, as people say it: "America/Chicago" → "Chicago". */
export const zoneCity = (zone: string) => {
  const city = (zone.split('/').at(-1) ?? zone).replace(/_/g, ' ');
  return RENAMED_CITIES[city] ?? city;
};

export const timeOf = (iso: string, timeZone?: string) =>
  formatDate(iso, {
    hour: 'numeric',
    minute: '2-digit',
    ...(timeZone && { timeZone }),
  });

/**
 * "Tue 21 Oct, 17:00" in the viewer's zone and, when the round was arranged in
 * another, "10:00 Chicago time" beside it.
 */
export function roundWhen(
  round: Pick<InterviewRoundView, 'starts_at' | 'time_zone'>,
  zone = activeZone(),
): { local: string; own?: string } {
  const local = formatDate(round.starts_at, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: zone,
  });
  const differs =
    round.time_zone !== zone &&
    zonedDateTime(new Date(round.starts_at), round.time_zone).time !==
      zonedDateTime(new Date(round.starts_at), zone).time;
  return differs
    ? {
        local,
        own: m.round_own_time({
          time: timeOf(round.starts_at, round.time_zone),
          city: zoneCity(round.time_zone),
        }),
      }
    : { local };
}

const googleStamp = (iso: string) =>
  iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** A prefilled Google Calendar event: no account is connected, nothing is sent. */
export function googleCalendarUrl(
  round: InterviewRoundView,
  app: { title: string; company: string },
  appUrl: string,
): string {
  const ends = roundEndsAt(round) ?? round.starts_at;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${round.title ?? kindLabel(round.kind)} — ${app.company}`,
    dates: `${googleStamp(round.starts_at)}/${googleStamp(ends)}`,
    details: `${app.title} — ${app.company}\n${appUrl}`,
    ...((round.location ?? round.meeting_url) && {
      location: round.location ?? round.meeting_url,
    }),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * An edit from the full form: only what differs from the round it was opened
 * on, so a change that arrived from Google meanwhile is not put back. An
 * optional field left empty is cleared.
 */
export function patchFrom(
  round: NewInterviewRound,
  editing: InterviewRoundView,
): InterviewRoundPatch {
  const next = {
    kind: round.kind,
    starts_at: round.starts_at,
    time_zone: round.time_zone,
    title: round.title ?? null,
    duration_minutes: round.duration_minutes ?? null,
    format: round.format ?? null,
    location: round.location ?? null,
    meeting_url: round.meeting_url ?? null,
    prep_notes: round.prep_notes ?? null,
  } satisfies InterviewRoundPatch;
  return Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) => value !== (editing[key as keyof typeof next] ?? null),
    ),
  );
}

/**
 * Save an edit. A sync with Google can touch the round while its form is open;
 * the patch holds only the owner's own changes, so it is made again on the
 * version found.
 */
export async function saveEdit(
  client: Pick<ApplicationClient, 'updateRound'>,
  editing: InterviewRoundView,
  patch: InterviewRoundPatch,
): Promise<void> {
  if (Object.keys(patch).length === 0) return;
  try {
    await client.updateRound(editing.id, editing.version, patch);
  } catch (error) {
    if (!(error instanceof ApplicationConflictError)) throw error;
    await client.updateRound(editing.id, error.version, patch);
  }
}

/** Save a blob under a name, through a temporary link. */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/* ---- Days ------------------------------------------------------------------ */

/*
 * A day in the calendar's arithmetic is a `Date` at this device's local
 * midnight — only a carrier. Which day an instant falls on is asked of the
 * account's zone (`zonedDateTime`), never of the carrier.
 */

/** `YYYY-MM-DD` of a day. */
export function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDay(key: string): Date {
  const [y, mo, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, mo - 1, d);
}

export function addDays(date: Date, n: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + n);
  return next;
}

/** Every local day in `[from, to]`. */
export function days(from: Date, to: Date): Date[] {
  const out: Date[] = [];
  for (let d = new Date(from); d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** 0 = Sunday … 6 = Saturday: the locale's first day of the week, Monday when unknown. */
export function weekStart(locale = getLocale()): number {
  try {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const first = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay;
    if (first) return first % 7;
  } catch {
    /* Unknown locale data: Monday. */
  }
  return 1;
}

export function startOfWeek(date: Date, first = weekStart()): Date {
  const offset = (date.getDay() - first + 7) % 7;
  return addDays(
    new Date(date.getFullYear(), date.getMonth(), date.getDate()),
    -offset,
  );
}

/** The month's grid: whole weeks from the one holding the 1st to the one holding the last day. */
export function monthGrid(month: Date, first = weekStart()): Date[] {
  const start = startOfWeek(
    new Date(month.getFullYear(), month.getMonth(), 1),
    first,
  );
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const end = addDays(startOfWeek(last, first), 6);
  return days(start, end);
}
