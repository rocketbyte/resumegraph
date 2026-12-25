import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { InterviewRoundView, ScheduleItem } from '@resumegraph/core';
import { Calendar } from './Calendar';
import type { ApplicationClient, CalendarClient } from '../api';
import { GoogleCalendarProvider } from '../features/google-calendar/googleCalendar';
import { dayKey } from '../features/interviews/rounds';
import { formatDate, setActiveZone } from '../i18n/index.js';

const today = new Date();
const at = (dayOffset: number, hour: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d;
};

const round: ScheduleItem = {
  type: 'interview',
  id: 'r1',
  application_id: 'a1',
  company: 'Acme',
  title: 'Data Analyst',
  kind: 'technical',
  status: 'scheduled',
  starts_at: at(1, 10).toISOString(),
  time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  meeting_url: 'https://meet.example.com/abc',
};

function client(items: ScheduleItem[] = [round]) {
  return {
    schedule: vi.fn(async () => items),
    list: vi.fn(async () => ({
      items: [
        {
          id: 'a1',
          title: 'Data Analyst',
          company: 'Acme',
          tags: [],
          documents: [],
          stage: 'applied',
          stage_history: [],
          version: 1,
          created_at: today.toISOString(),
          updated_at: today.toISOString(),
        },
        {
          id: 'a2',
          title: 'Engineer',
          company: 'Globex',
          tags: [],
          documents: [],
          stage: 'saved',
          stage_history: [],
          version: 1,
          created_at: today.toISOString(),
          updated_at: today.toISOString(),
        },
      ],
    })),
    scheduleRound: vi.fn(async () => ({})),
    updateRound: vi.fn(async () => ({})),
    roundCalendarFile: vi.fn(),
  } as unknown as ApplicationClient;
}

const profile = { uid: 'u1', created_at: '2026-01-01T00:00:00.000Z' };

function renderCalendar(c: ApplicationClient, path = '/calendar') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/calendar" element={<Calendar client={c} />} />
      </Routes>
    </MemoryRouter>,
  );
}

const width = window.innerWidth;
afterEach(() => {
  window.innerWidth = width;
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('Calendar', () => {
  it('opens a round to show its details and actions', async () => {
    renderCalendar(client(), '/calendar?view=agenda');
    fireEvent.click(await screen.findByRole('button', { name: /Acme/ }));
    expect(
      await screen.findByRole('link', { name: 'Open application' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Download calendar file' }),
    ).toBeTruthy();
  });

  it('reads the month it shows, and marks each day with its count', async () => {
    const c = client();
    // Tomorrow's month, not today's: on the last of a month they differ.
    const tomorrow = at(1, 0);
    renderCalendar(c, `/calendar?view=month&date=${dayKey(tomorrow)}`);
    const grid = await screen.findByRole('grid');
    await waitFor(() => expect(c.schedule).toHaveBeenCalled());
    const day = formatDate(tomorrow, { dateStyle: 'full' });
    const cell = within(grid).getByRole('gridcell', {
      name: (name) => name.startsWith(`${day},`),
    });
    expect(cell.getAttribute('aria-label')).toContain('1 item');
  });

  it('schedules from an empty slot, asking which application', async () => {
    const c = client([]);
    renderCalendar(c, `/calendar?view=week&date=${dayKey(today)}`);
    const slot = (
      await screen.findAllByRole('button', { name: /at 14:00$/ })
    )[3];
    fireEvent.click(slot as HTMLElement);
    const sheet = await screen.findByRole('dialog', {
      name: 'Schedule a round',
    });
    expect(within(sheet).getByLabelText('Application')).toBeTruthy();
    expect(
      (within(sheet).getByLabelText('Time') as HTMLInputElement).value,
    ).toBe('14:00');
  });

  it('keeps the days of the account zone on a device in another, and offers that one', async () => {
    /* Thursday 19:30 for the account; already Friday morning on the device. */
    vi.stubEnv('TZ', 'Asia/Tokyo');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-22T23:30:00Z'));
    setActiveZone('America/Santo_Domingo');
    const items: ScheduleItem[] = [
      { ...round, starts_at: '2026-10-23T02:00:00.000Z' },
      {
        type: 'deadline',
        application_id: 'a2',
        company: 'Globex',
        title: 'Engineer',
        date: '2026-10-23',
      },
    ];
    const onSaveProfile = vi.fn(async () => profile);
    const c = client(items);
    render(
      <MemoryRouter initialEntries={['/calendar?view=agenda']}>
        <Calendar client={c} profile={profile} onSaveProfile={onSaveProfile} />
      </MemoryRouter>,
    );

    const day = async (name: string) =>
      (await screen.findByRole('heading', { level: 3, name })).closest(
        'li',
      ) as HTMLElement;
    expect(
      within(await day('Today')).getByRole('button', {
        name: /10:00 PM.*Acme/,
      }),
    ).toBeTruthy();
    expect(
      within(await day('Tomorrow')).getByRole('link', { name: /Globex/ }),
    ).toBeTruthy();

    /* A reminder dated today under Tokyo time is filed on the 21st, 15:00 UTC:
       the read has to reach back to it. */
    const [from] = vi.mocked(c.schedule).mock.calls.at(-1) as [string, string];
    expect(from <= '2026-10-21T15:00:00.000Z').toBe(true);

    fireEvent.click(
      screen.getByRole('button', { name: 'Keep Atlantic Standard Time' }),
    );
    await waitFor(() =>
      expect(onSaveProfile).toHaveBeenCalledWith({
        time_zone: 'America/Santo_Domingo',
      }),
    );
  });

  it('adds what Google suggests before its panel opens, and dismisses the rest', async () => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const suggestion = (id: string, title: string, hour: number) =>
      ({
        type: 'suggestion',
        id,
        title,
        starts_at: at(1, hour).toISOString(),
        ends_at: at(1, hour + 1).toISOString(),
        time_zone: zone,
        repeats: false,
      }) satisfies ScheduleItem;
    /* What the server holds: the screen reads it again after each decision. */
    let held: ScheduleItem[] = [
      suggestion('s1', 'Call with Acme', 10),
      suggestion('s2', 'Dentist', 12),
    ];
    const without = (id: string) =>
      held.filter((i) => i.type !== 'suggestion' || i.id !== id);
    const added: InterviewRoundView = {
      id: 'r9',
      title: 'Call with Acme',
      kind: 'other',
      status: 'scheduled',
      starts_at: at(1, 10).toISOString(),
      /* A name Google sends and browsers list as Asia/Calcutta. */
      time_zone: 'Asia/Kolkata',
      google: { managed: true },
      duration_minutes: 60,
      version: 1,
      created_at: today.toISOString(),
      updated_at: today.toISOString(),
    };
    const c = client();
    vi.mocked(c.schedule).mockImplementation(async () => held);
    const google = {
      status: vi.fn(async () => ({
        state: 'connected',
        calendar_name: 'Main',
        last_synced_at: today.toISOString(),
        stale: false,
        suggestions: held.filter((i) => i.type === 'suggestion').length,
      })),
      accept: vi.fn(async (id: string) => {
        held = [
          ...without(id),
          {
            type: 'interview',
            id: added.id,
            title: 'Call with Acme',
            round_title: 'Call with Acme',
            kind: 'other',
            status: 'scheduled',
            starts_at: added.starts_at,
            time_zone: zone,
          },
        ];
        return added;
      }),
      dismiss: vi.fn(async (id: string) => {
        held = without(id);
        return 1;
      }),
    } as unknown as CalendarClient;
    render(
      <MemoryRouter initialEntries={['/calendar?view=agenda']}>
        <GoogleCalendarProvider client={google}>
          <Calendar client={c} />
        </GoogleCalendarProvider>
      </MemoryRouter>,
    );

    fireEvent.click(
      await screen.findByRole('button', { name: 'Add Call with Acme' }),
    );
    const panel = await screen.findByRole('dialog', { name: 'Edit round' });
    expect(within(panel).getByLabelText('Application')).toBeTruthy();
    fireEvent.change(within(panel).getByLabelText('Prep notes'), {
      target: { value: 'Ask about the team' },
    });
    fireEvent.click(within(panel).getByRole('button', { name: /^Save/ }));
    await waitFor(() =>
      expect(c.updateRound).toHaveBeenCalledWith('r9', 1, {
        prep_notes: 'Ask about the team',
      }),
    );

    fireEvent.click(
      await screen.findByRole('button', { name: 'Dismiss Dentist' }),
    );
    await waitFor(() => expect(screen.queryByText('Dentist')).toBeNull());
    expect(google.dismiss).toHaveBeenCalledWith('s2');

    /* Added and left without an application: still there, and no suggestion. */
    expect(
      screen.getAllByRole('button', { name: /Call with Acme/ }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole('button', { name: 'Add Call with Acme' }),
    ).toBeNull();
  });
});
