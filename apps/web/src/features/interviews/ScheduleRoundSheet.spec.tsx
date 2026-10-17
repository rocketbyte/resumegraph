import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ScheduleRoundSheet } from './ScheduleRoundSheet';

describe('ScheduleRoundSheet', () => {
  it('says when a time falls in a daylight-saving gap, and saves the moved time', async () => {
    const onSubmit = vi.fn(async () => undefined);
    render(
      <ScheduleRoundSheet
        open
        applications={[{ id: 'a1', title: 'Analyst', company: 'Acme' }]}
        prefill={{ date: '2026-03-08', time: '02:30' }}
        onClose={() => undefined}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.change(screen.getByLabelText('Time zone'), {
      target: { value: 'America/Chicago' },
    });
    expect((await screen.findByRole('status')).textContent).toMatch(
      /clocks change/,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        'a1',
        expect.objectContaining({
          starts_at: '2026-03-08T08:00:00.000Z',
          time_zone: 'America/Chicago',
        }),
      ),
    );
  });

  it('refuses a meeting link that is not https', async () => {
    const onSubmit = vi.fn(async () => undefined);
    render(
      <ScheduleRoundSheet
        open
        applications={[{ id: 'a1', title: 'Analyst', company: 'Acme' }]}
        onClose={() => undefined}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.change(screen.getByLabelText('Meeting link'), {
      target: { value: 'http://meet.example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    expect(await screen.findByText('Use an https:// link.')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
