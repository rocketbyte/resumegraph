import { fireEvent, render, screen } from '@testing-library/react';
import { UnauthorizedError, type TailoredResume } from '@cvgs/core';
import App from './app';
import type { TailorClient } from '../api';

const tailored: TailoredResume = {
  resume_object: {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [],
    summary: 'Site Reliability Engineer',
    skills: [{ category: 'Infra', items: ['Kubernetes'] }],
    experience: [
      {
        company: 'Acme',
        title: 'SRE',
        start: '2020-01',
        end: 'Present',
        bullets: ['Operated Kubernetes'],
        tech: ['Kubernetes'],
      },
    ],
    education: [],
    certifications: [],
  },
  changes: ['surfaced kubernetes'],
  still_missing: ['terraform'],
};

function mockClient(overrides: Partial<TailorClient> = {}): TailorClient {
  return {
    intakeResume: async (i) => ({
      resume_ref: 'ref',
      resume_text: 'resume_text' in i ? i.resume_text : 'PDF TEXT',
    }),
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
        {
          requirement_id: 'k8s',
          requirement: 'Kubernetes',
          priority: 'must_have',
          evidence: 'partial',
          question: 'How deep is your Kubernetes experience?',
        },
      ],
    }),
    submitAnswers: async (_id, _req, onDelta) => {
      onDelta('drafting…');
      return tailored;
    },
    getRun: async () => ({ run_id: 'run-1', status: 'done' }),
    ...overrides,
  };
}

function fillIntake() {
  fireEvent.change(screen.getByLabelText('Paste resume'), {
    target: { value: 'my resume' },
  });
  fireEvent.change(screen.getByLabelText('Job description'), {
    target: { value: 'senior SRE' },
  });
}

describe('tailoring flow', () => {
  it('gates Continue until both inputs are present', () => {
    render(<App client={mockClient()} />);
    const button = screen.getByRole('button', {
      name: 'Continue',
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fillIntake();
    expect(button.disabled).toBe(false);
  });

  it('runs intake → one-question interview → streamed review', async () => {
    render(<App client={mockClient()} />);
    fillIntake();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    // Question 1 of 2
    await screen.findByText('Question 1 of 2');
    expect(screen.getByText('Have you used Terraform?')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Your answer'), {
      target: { value: 'yes, 3 years' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));

    // Question 2 of 2 -> Generate
    await screen.findByText('Question 2 of 2');
    fireEvent.change(screen.getByLabelText('Your answer'), {
      target: { value: 'ran prod clusters' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Generate resume' }));

    // Review renders the resume + still_missing
    await screen.findByText('Ada Lovelace');
    expect(screen.getByText('terraform')).toBeTruthy();
  });

  it('shows a signed-out state on 401', async () => {
    const client = mockClient({
      createRun: async () => {
        throw new UnauthorizedError();
      },
    });
    render(<App client={client} />);
    fillIntake();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await screen.findByText('Please sign in to continue.');
  });
});
