import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { UpNext } from '@resumegraph/core';
import type { ApplicationClient } from '../../api';
import { UpNextBell } from './UpNextPanel';
import { UpNextProvider } from './upNext';

const empty: UpNext = {
  overdue: [],
  today: [],
  week: [],
  counts: { overdue: 0, today: 0 },
  active_applications: 1,
};

function renderPanel(data: UpNext, over: Partial<ApplicationClient> = {}) {
  const client = {
    upNext: vi.fn(async () => data),
    acceptSuggestion: vi.fn(async () => ({ action: 'reminder' })),
    dismissSuggestion: vi.fn(async () => undefined),
    completeReminder: vi.fn(async () => ({})),
    ...over,
  } as unknown as ApplicationClient;
  render(
    <MemoryRouter>
      <UpNextProvider client={client}>
        <UpNextBell onAdd={() => undefined} onChanged={() => undefined} />
      </UpNextProvider>
    </MemoryRouter>,
  );
  return client;
}

async function openBell() {
  fireEvent.click(await screen.findByRole('button', { name: /^Up next/ }));
}

describe('Up next', () => {
  it('labels a suggestion as one, and accepting it words the reminder', async () => {
    const client = renderPanel({
      ...empty,
      overdue: [
        {
          type: 'suggestion',
          suggestion: {
            key: 'follow_up:a1:2026-10-01T00:00:00.000Z',
            kind: 'follow_up',
            application_id: 'a1',
            company: 'Globex',
            title: 'Analyst',
            due_date: '2026-10-15',
            days: 9,
          },
        },
      ],
      counts: { overdue: 1, today: 0 },
    });
    await openBell();
    expect(
      await screen.findByText('Follow up with Globex — no news for 9 days'),
    ).toBeTruthy();
    expect(screen.getByText('Suggested')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remind me' }));
    await waitFor(() =>
      expect(client.acceptSuggestion).toHaveBeenCalledWith(
        'follow_up:a1:2026-10-01T00:00:00.000Z',
        expect.any(String),
        'Follow up with Globex',
      ),
    );
  });

  it('marks the owner’s own reminder done', async () => {
    const client = renderPanel({
      ...empty,
      today: [
        {
          type: 'reminder',
          reminder: {
            id: 'm1',
            title: 'Send portfolio link',
            due: { date: '2026-10-16' },
            status: 'open',
            origin: 'user',
            due_sort: '2026-10-16T00:00:00.000Z',
            version: 1,
            created_at: '2026-10-10T00:00:00.000Z',
            updated_at: '2026-10-10T00:00:00.000Z',
          },
        },
      ],
      counts: { overdue: 0, today: 1 },
    });
    await openBell();
    expect(await screen.findByText('Send portfolio link')).toBeTruthy();
    expect(screen.queryByText('Suggested')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() =>
      expect(client.completeReminder).toHaveBeenCalledWith('m1', true),
    );
  });
});
