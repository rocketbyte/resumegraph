import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Insights } from '@cvgs/core';
import type { ApplicationClient } from '../../api';
import { InsightsView } from './InsightsView';

const insights: Insights = {
  period: '30d',
  applied: 8,
  saved: 0,
  funnel: [
    { stage: 'applied', reached: 8, n: 8, of: 8, rate: 1 },
    { stage: 'screening', reached: 4, n: 4, of: 8, rate: 0.5 },
    { stage: 'interviewing', reached: 3, n: 3, of: 4 },
    { stage: 'offer', reached: 2, n: 2, of: 3 },
    { stage: 'accepted', reached: 0, n: 0, of: 2 },
  ],
  closed: { rejected: 2, withdrawn: 1, no_response: 0 },
  response: { n: 5, of: 7, rate: 5 / 7, median_days: 6, waiting: 2 },
  weekly: Array.from({ length: 12 }, (_, i) => ({
    week_start: `2026-${String(8 + Math.floor(i / 4)).padStart(2, '0')}-0${(i % 4) + 1}`,
    applied: i % 3,
  })),
  by_source: [{ source: 'referral', n: 2, of: 3 }],
  tailored: { ready: false, tailored_count: 3, not_tailored_count: 2 },
  salary: [],
};

function renderView(data: Insights = insights) {
  const client = {
    insights: vi.fn(async () => data),
  } as unknown as ApplicationClient;
  render(
    <InsightsView
      client={client}
      period="30d"
      onPeriod={() => undefined}
      onSetGoal={async () => undefined}
    />,
  );
  return client;
}

describe('Insights', () => {
  it('leads with the measures and their denominators', async () => {
    renderView();
    expect(
      await screen.findByText(
        '8 applied · 5 of 7 (71%) answered · median 6 days to an answer · 2 waiting',
      ),
    ).toBeTruthy();
  });

  it('gives a count, never a percentage, below five cases', async () => {
    renderView();
    const funnel = (await screen.findByText('Funnel')).closest(
      'section',
    ) as HTMLElement;
    expect(within(funnel).getByText('2 of 3')).toBeTruthy();
    expect(within(funnel).queryByText(/67%/)).toBeNull();
  });

  it('shows the same figures as a table', async () => {
    renderView();
    const funnel = (await screen.findByText('Funnel')).closest(
      'section',
    ) as HTMLElement;
    fireEvent.click(
      within(funnel).getByRole('button', { name: 'View as table' }),
    );
    const rows = within(within(funnel).getByRole('table')).getAllByRole('row');
    expect(rows.map((r) => r.textContent)).toContain('Offer22 of 3');
  });

  it('says why a saved application is not counted yet', async () => {
    renderView({ ...insights, applied: 0, saved: 1 });
    expect(
      await screen.findByText(
        '1 application is saved but not sent yet. Move it to Applied when you send it, and it counts here.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/Try a longer period/)).toBeNull();
  });

  it('holds back the tailored comparison until both groups have five', async () => {
    renderView();
    expect(
      await screen.findByText(
        'Shown once you have 5 applications each way (now 3 and 2).',
      ),
    ).toBeTruthy();
  });
});
