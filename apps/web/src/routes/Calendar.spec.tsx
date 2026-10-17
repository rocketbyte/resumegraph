import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ScheduleItem } from '@cvgs/core';
import { Calendar } from './Calendar';
import type { ApplicationClient } from '../api';
import { dayKey } from '../features/interviews/rounds';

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
    roundCalendarFile: vi.fn(),
  } as unknown as ApplicationClient;
}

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
});

describe('Calendar', () => {
  it('shows the agenda on a phone, with Join opening a new tab safely', async () => {
    window.innerWidth = 390;
    renderCalendar(client());
    expect(await screen.findByText('Tomorrow')).toBeTruthy();
    const join = screen.getByRole('link', { name: 'Join' });
    expect(join.getAttribute('target')).toBe('_blank');
    expect(join.getAttribute('rel')).toBe('noopener noreferrer');
  });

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
    renderCalendar(c, `/calendar?view=month&date=${dayKey(today)}`);
    const grid = await screen.findByRole('grid');
    await waitFor(() => expect(c.schedule).toHaveBeenCalled());
    const tomorrow = at(1, 0);
    const cell = within(grid)
      .getAllByRole('gridcell')
      .find((el) => el.getAttribute('data-day') === dayKey(tomorrow));
    expect(cell?.getAttribute('aria-label')).toContain('1 item');
  });

  it('moves between days with the arrow keys', async () => {
    renderCalendar(client([]), `/calendar?view=week&date=${dayKey(today)}`);
    const grid = await screen.findByRole('grid');
    const focused = within(grid)
      .getAllByRole('gridcell')
      .find((el) => el.tabIndex === 0) as HTMLElement;
    focused.focus();
    fireEvent.keyDown(focused, { key: 'ArrowRight' });
    const next = within(grid)
      .getAllByRole('gridcell')
      .find((el) => el.tabIndex === 0) as HTMLElement;
    expect(next.getAttribute('data-day')).toBe(dayKey(at(1, 0)));
  });

  it('schedules from an empty slot, asking which application', async () => {
    const c = client([]);
    renderCalendar(c, `/calendar?view=week&date=${dayKey(today)}`);
    await screen.findByRole('grid');
    const slot = screen.getAllByRole('button', { name: /at 14:00$/ })[3];
    fireEvent.click(slot as HTMLElement);
    const sheet = await screen.findByRole('dialog', {
      name: 'Schedule a round',
    });
    expect(within(sheet).getByLabelText('Application')).toBeTruthy();
    expect(
      (within(sheet).getByLabelText('Time') as HTMLInputElement).value,
    ).toBe('14:00');
  });
});
