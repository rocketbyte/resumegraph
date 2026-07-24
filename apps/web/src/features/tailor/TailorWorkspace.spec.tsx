import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { TailoredResume } from '@cvgs/core';
import { TailorWorkspace } from './TailorWorkspace';
import type { TailorClient } from '../../api';

const tailored: TailoredResume = {
  resume_object: {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [],
    summary: 'SRE',
    skills: [],
    experience: [],
    education: [],
    certifications: [],
  },
  changes: [],
  still_missing: ['terraform'],
};

function mockClient(): TailorClient {
  return {
    intakeResume: async () => ({ resume_ref: 'ref', resume_text: 'text' }),
    intakeJob: async (i) => ({ job_text: i.job_text }),
    createRun: async () => ({
      run_id: 'run-1',
      match_score: 50,
      questions: [
        {
          requirement_id: 'terraform',
          requirement: 'Terraform',
          priority: 'must_have',
          evidence: 'none',
          question: 'Have you used Terraform?',
        },
      ],
    }),
    submitAnswers: async (_id, _req, onDelta) => {
      onDelta('drafting…');
      return tailored;
    },
    getRun: async () => ({ run_id: 'run-1', status: 'done' }),
  };
}

function renderWorkspace() {
  return render(
    <MemoryRouter>
      <TailorWorkspace client={mockClient()} />
    </MemoryRouter>,
  );
}

describe('TailorWorkspace', () => {
  it('starts on the Upload step', () => {
    renderWorkspace();
    expect(screen.getByText('Upload').closest('li')?.getAttribute('aria-current')).toBe(
      'step',
    );
  });

  it('walks Upload → Interview → Review with a copy affordance', async () => {
    renderWorkspace();

    // Upload
    fireEvent.change(screen.getByLabelText('Paste resume'), {
      target: { value: 'my resume' },
    });
    fireEvent.change(screen.getByLabelText('Job description'), {
      target: { value: 'senior SRE' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    // Interview
    await screen.findByText('Have you used Terraform?');
    expect(screen.getByText('Interview').closest('li')?.getAttribute('aria-current')).toBe(
      'step',
    );
    fireEvent.change(screen.getByLabelText('Your answer'), {
      target: { value: 'yes, 3 years' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Generate resume' }));

    // Review: ATS-ready doc + match score + copy affordance
    await screen.findByText('Ada Lovelace');
    expect(screen.getByText('Match 50%')).toBeTruthy();
    expect(screen.getByRole('button', { name: /copy as text/i })).toBeTruthy();
    expect(screen.getByText('terraform')).toBeTruthy(); // still_missing surfaced
  });
});
