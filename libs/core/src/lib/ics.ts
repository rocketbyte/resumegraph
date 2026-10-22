import type { InterviewKind } from './interview-kind.js';
import { roundEndsAt, type InterviewRoundView } from './interview-round.js';

const KIND_NAMES: Record<InterviewKind, string> = {
  recruiter_call: 'Recruiter call',
  phone_screen: 'Phone screen',
  technical: 'Technical interview',
  behavioral: 'Behavioral interview',
  case_study: 'Case study',
  take_home: 'Take-home due',
  panel: 'Panel interview',
  onsite: 'Onsite',
  final: 'Final interview',
  other: 'Interview',
};

/** RFC 5545 §3.3.11: backslash, semicolon, comma and newlines are escaped. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/** RFC 5545 §3.1: lines longer than 75 octets continue on a line starting with a space. */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const out: string[] = [];
  let current = '';
  let octets = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    const limit = out.length === 0 ? 75 : 74;
    if (octets + size > limit) {
      out.push(current);
      current = '';
      octets = 0;
    }
    current += char;
    octets += size;
  }
  out.push(current);
  return out.join('\r\n ');
}

const stamp = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/**
 * One round as a calendar file the candidate adds to their own calendar.
 * Carries the kind, company, role, time, place and a link back — never prep
 * notes or a reflection.
 *
 * @param appUrl the application's page, linked from the event.
 */
export function toIcs(
  round: InterviewRoundView,
  app: { title: string; company: string },
  appUrl: string,
  now: Date = new Date(),
): string {
  const ends = roundEndsAt(round);
  const place = round.location ?? round.meeting_url;
  const lines = [
    'BEGIN:VCALENDAR',
    'PRODID:-//ResumeGraph//Interviews//EN',
    'VERSION:2.0',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${round.id}@resumegraph`,
    `DTSTAMP:${stamp(now.toISOString())}`,
    `DTSTART:${stamp(round.starts_at)}`,
    ...(ends ? [`DTEND:${stamp(ends)}`] : []),
    `SUMMARY:${escapeIcsText(`${round.title ?? KIND_NAMES[round.kind]} — ${app.company}`)}`,
    ...(place ? [`LOCATION:${escapeIcsText(place)}`] : []),
    ...(round.meeting_url ? [`URL:${round.meeting_url}`] : []),
    `DESCRIPTION:${escapeIcsText(`${app.title} at ${app.company}\n${appUrl}`)}`,
    ...(round.status === 'cancelled' ? ['STATUS:CANCELLED'] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(foldIcsLine).join('\r\n')}\r\n`;
}
