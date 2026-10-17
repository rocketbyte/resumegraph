import { describe, expect, it } from 'vitest';
import {
  InterviewRoundPatchSchema,
  NewInterviewRoundSchema,
  ScheduleQuerySchema,
  applyRoundPatch,
  newInterviewRound,
  toInterviewRoundView,
} from './interview-round.js';
import { foldIcsLine, toIcs } from './ics.js';

const now = new Date('2026-10-16T12:00:00.000Z');

function round(input: Record<string, unknown> = {}) {
  return newInterviewRound(
    NewInterviewRoundSchema.parse({
      kind: 'technical',
      starts_at: '2026-10-20T15:00:00.000Z',
      time_zone: 'America/Chicago',
      duration_minutes: 60,
      format: 'video',
      meeting_url: 'https://meet.example.com/abc',
      prep_notes: 'Revise system design; ask about on-call',
      ...input,
    }),
    { id: 'r1', owner_id: 'u1', application_id: 'a1' },
    now,
  );
}

describe('a round', () => {
  it('refuses a made-up zone, a plain-http link and a field for people', () => {
    const base = {
      kind: 'technical',
      starts_at: '2026-10-20T15:00:00.000Z',
      time_zone: 'America/Chicago',
    };
    expect(NewInterviewRoundSchema.safeParse(base).success).toBe(true);
    expect(
      NewInterviewRoundSchema.safeParse({ ...base, time_zone: 'Mars/Base' })
        .success,
    ).toBe(false);
    expect(
      NewInterviewRoundSchema.safeParse({
        ...base,
        meeting_url: 'http://meet.example.com',
      }).success,
    ).toBe(false);
    expect(
      NewInterviewRoundSchema.safeParse({ ...base, interviewer: 'Ana' })
        .success,
    ).toBe(false);
  });

  it('names what a patch changed for the log', () => {
    const r = round();
    expect(
      applyRoundPatch(r, { status: 'completed', reflection: 'Went well' }, now)
        .change,
    ).toBe('interview_completed');
    expect(
      applyRoundPatch(r, { starts_at: '2026-10-21T15:00:00.000Z' }, now).change,
    ).toBe('interview_rescheduled');
    expect(applyRoundPatch(r, { prep_notes: 'x' }, now).change).toBeUndefined();
    const cleared = applyRoundPatch(
      r,
      InterviewRoundPatchSchema.parse({ meeting_url: null }),
      now,
    ).next;
    expect(cleared).not.toHaveProperty('meeting_url');
    expect(cleared.version).toBe(2);
  });
});

describe('the schedule window', () => {
  it('takes up to 62 days and refuses wider', () => {
    expect(
      ScheduleQuerySchema.safeParse({
        from: '2026-10-01T00:00:00.000Z',
        to: '2026-12-01T00:00:00.000Z',
      }).success,
    ).toBe(true);
    expect(
      ScheduleQuerySchema.safeParse({
        from: '2026-10-01T00:00:00.000Z',
        to: '2026-12-30T00:00:00.000Z',
      }).success,
    ).toBe(false);
  });
});

describe('the calendar file', () => {
  const ics = toIcs(
    toInterviewRoundView(round({ location: 'HQ; floor 3, room A' })),
    { title: 'Data Analyst', company: 'Acme' },
    'https://app.example.com/applications/a1',
    now,
  );

  it('is one event at the round’s time, escaped, with no prep notes', () => {
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('DTSTART:20261020T150000Z');
    expect(ics).toContain('DTEND:20261020T160000Z');
    expect(ics).toContain('SUMMARY:Technical interview — Acme');
    expect(ics).toContain('LOCATION:HQ\\; floor 3\\, room A');
    expect(ics).not.toContain('system design');
    expect(ics.endsWith('\r\n')).toBe(true);
  });

  it('folds long lines at 75 octets', () => {
    const folded = foldIcsLine(`DESCRIPTION:${'é'.repeat(60)}`);
    for (const line of folded.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(folded.replace(/\r\n /g, '')).toBe(`DESCRIPTION:${'é'.repeat(60)}`);
  });
});
