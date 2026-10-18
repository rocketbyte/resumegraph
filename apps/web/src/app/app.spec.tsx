import { fireEvent, render, screen, act } from '@testing-library/react';
import { vi } from 'vitest';
import { UnauthorizedError, type TailoredResume } from '@cvgs/core';
import App, { type AuthControls } from './app';
import type { TailorClient } from '../api';

const POSTING =
  'Senior SRE at Globex. Requirements: 5+ years running Kubernetes in production, Terraform, on-call ownership, incident reviews, and observability with Prometheus and Grafana. Nice to have: Go, AWS, and calm during outages.';

/**
 * Stub auth so tests never initialize Firebase. `emit` lets a test drive auth
 * state changes; by default the subscription reports signed-out immediately,
 * matching a fresh visitor.
 */
function stubAuth(
  overrides: Partial<AuthControls> = {},
): AuthControls & { emit: (signedIn: boolean) => void } {
  let listener: ((signedIn: boolean) => void) | null = null;
  return {
    signIn: vi.fn(async () => undefined),
    signOut: vi.fn(async () => undefined),
    onAuthChange: (cb) => {
      listener = cb;
      cb(false);
      return () => {
        listener = null;
      };
    },
    emit: (signedIn) => act(() => listener?.(signedIn)),
    ...overrides,
  };
}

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
  answer_placements: [],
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
          role_options: [],
        },
        {
          requirement_id: 'k8s',
          requirement: 'Kubernetes',
          priority: 'must_have',
          evidence: 'partial',
          question: 'How deep is your Kubernetes experience?',
          role_options: [],
        },
      ],
    }),
    submitAnswers: async (_id, _req, onDelta) => {
      onDelta('drafting…');
      return tailored;
    },
    getRun: async () => ({ run_id: 'run-1', status: 'done' }),
    retryAnalysis: async () => {
      throw new Error('not used');
    },
    retryWrite: async () => {
      throw new Error('not used');
    },
    ...overrides,
  };
}

/** Provide the resume through the dropzone's file input (the only upload path). */
async function uploadResume(name = 'cv.txt') {
  const input = document.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;
  // The drop zone reads files asynchronously, as a browser does.
  await act(async () => {
    fireEvent.change(input, {
      target: {
        files: [new File(['my resume'], name, { type: 'text/plain' })],
      },
    });
  });
}

async function fillIntake() {
  await uploadResume();
  fireEvent.change(screen.getByLabelText('Job posting'), {
    target: { value: POSTING },
  });
}

describe('tailoring flow', () => {
  it('gates Continue until both inputs are present', async () => {
    render(<App client={mockClient()} auth={stubAuth()} />);
    const button = screen.getByRole('button', {
      name: /continue to interview/i,
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    await fillIntake();
    expect(button.disabled).toBe(false);
  });

  it('runs intake → one-question interview → streamed review', async () => {
    render(<App client={mockClient()} auth={stubAuth()} />);
    await fillIntake();
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );

    fireEvent.click(
      await screen.findByRole('button', { name: /start interview/i }),
    );

    // Question 1 of 2
    await screen.findByText('Question 1 of 2');
    expect(screen.getByText('Have you used Terraform?')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/your answer to question/i), {
      target: { value: 'yes, 3 years' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }));

    // Question 2 of 2 -> Generate
    await screen.findByText('Question 2 of 2');
    fireEvent.change(screen.getByLabelText(/your answer to question/i), {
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
    render(<App client={client} auth={stubAuth()} />);
    await fillIntake();
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );
    await screen.findByText('Please sign in to continue.');
    // The signed-out state must offer a way out, not be a dead end.
    expect(
      screen.getAllByRole('button', { name: 'Sign in with Google' }).length,
    ).toBeGreaterThan(0);
  });

  it('shows sign-in when signed out and sign-out when signed in', async () => {
    const auth = stubAuth();
    render(<App client={mockClient()} auth={auth} />);

    // Fresh visitor: header offers sign-in, not sign-out.
    expect(
      screen.getByRole('button', { name: 'Sign in with Google' }),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();

    // Auth state flips after load — the control follows without a reload.
    auth.emit(true);
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Sign in with Google' }),
    ).toBeNull();
  });

  it('sign-in control initiates authentication', () => {
    const auth = stubAuth();
    render(<App client={mockClient()} auth={auth} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Sign in with Google' }),
    );
    expect(auth.signIn).toHaveBeenCalledOnce();
  });
});
