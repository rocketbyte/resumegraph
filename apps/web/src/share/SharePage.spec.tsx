import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PublicResumeView } from '@resumegraph/core';
import { SharePage, type PublicResumeSource } from './SharePage';

const view = {
  resume: {
    name: 'Ada Lovelace',
    contact: {},
    links: [],
    summary: 'Keeps systems up.',
    skills: [],
    experience: [
      {
        company: 'Acme',
        title: 'SRE',
        start: '2020-01',
        end: 'Present',
        bullets: ['Cut p99 latency 40%'],
      },
    ],
    education: [],
  },
} as unknown as PublicResumeView;

function source(found: PublicResumeView | null = view) {
  return {
    get: vi.fn(async () => found),
    countView: vi.fn(async () => undefined),
  } satisfies PublicResumeSource;
}

afterEach(() => localStorage.clear());

describe('the shared resume page (#142)', () => {
  it('shows the resume, and counts the visit once a day', async () => {
    const s = source();
    const first = render(<SharePage linkId="link-1" source={s} />);
    expect(await screen.findByText('Cut p99 latency 40%')).toBeTruthy();
    expect(s.countView).toHaveBeenCalledTimes(1);
    first.unmount();

    render(<SharePage linkId="link-1" source={s} />);
    await screen.findByText('Cut p99 latency 40%');
    expect(s.countView).toHaveBeenCalledTimes(1);
  });

  it('does not count the owner opening their own link', async () => {
    localStorage.setItem('rg.share.own.link-1', '1');
    const s = source();
    render(<SharePage linkId="link-1" source={s} />);
    await screen.findByText('Cut p99 latency 40%');
    expect(s.countView).not.toHaveBeenCalled();
  });

  it('says a revoked link is no longer available', async () => {
    const s = source(null);
    render(<SharePage linkId="gone" source={s} />);
    expect(
      await screen.findByRole('heading', {
        name: 'This link is no longer available',
      }),
    ).toBeTruthy();
    expect(s.countView).not.toHaveBeenCalled();
  });

  it('shows the scores its owner published (#146)', async () => {
    const s = source({
      ...view,
      assessments: [
        { topic: 'Kubernetes', percent: 92, taken_at: '2026-10-01T10:00:00Z' },
      ],
    });
    render(<SharePage linkId="link-1" source={s} />);
    const panel = await screen.findByRole('region', {
      name: 'Verified skills',
    });
    expect(panel.textContent).toContain('Kubernetes');
    expect(screen.getByRole('img', { name: 'Kubernetes: 92%' })).toBeTruthy();
  });
});
