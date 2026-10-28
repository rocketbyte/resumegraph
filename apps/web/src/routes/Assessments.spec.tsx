import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { AssessmentList, AssessmentResultView } from '@resumegraph/core';
import type { AssessmentsClient } from '../api/assessments.js';
import { Assessments } from './Assessments';

const best = {
  score: 11,
  total: 12,
  percent: 92,
  taken_at: '2026-10-27T10:00:00Z',
  duration_s: 300,
};

function client(list: AssessmentList): AssessmentsClient {
  return {
    list: vi.fn(async () => list),
    prepare: vi.fn(),
    grade: vi.fn(),
    setPublic: vi.fn(),
    remove: vi.fn(),
  };
}

describe('the assessments list (#146)', () => {
  it('offers a test for each profile skill, with the best score once taken', async () => {
    render(
      <MemoryRouter>
        <Assessments
          client={client({
            has_profile: true,
            topics: [
              {
                topic: 'Kubernetes',
                slug: 'kubernetes',
                in_profile: true,
                result: {
                  topic: 'Kubernetes',
                  attempts: 2,
                  best,
                  latest: { ...best, attempt_id: 'a' },
                  public: true,
                  updated_at: best.taken_at,
                } as AssessmentResultView,
              },
              { topic: 'Go', slug: 'go', in_profile: true, result: null },
            ],
          })}
        />
      </MemoryRouter>,
    );

    const taken = await screen.findByRole('link', { name: /Kubernetes/ });
    expect(taken.getAttribute('href')).toBe('/assessments/kubernetes');
    expect(taken.textContent).toContain('Best 92%');
    expect(taken.textContent).toContain('On your public resume');
    const fresh = screen.getByRole('link', { name: /Go/ });
    expect(fresh.textContent).toContain('Not taken yet');
  });

  it('sends someone with no career profile to tailor their first resume', async () => {
    render(
      <MemoryRouter>
        <Assessments client={client({ has_profile: false, topics: [] })} />
      </MemoryRouter>,
    );
    const cta = await screen.findByRole('link', { name: /Tailor a resume/ });
    expect(cta.getAttribute('href')).toBe('/resumes/new');
  });
});
