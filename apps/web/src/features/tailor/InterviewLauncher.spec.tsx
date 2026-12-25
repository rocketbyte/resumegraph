import { fireEvent, render, screen } from '@testing-library/react';
import {
  Link,
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { TailorClient } from '../../api';
import {
  InterviewLauncherProvider,
  useInterviewLink,
} from './InterviewLauncher';

const client: TailorClient = {
  intakeResume: async () => ({ resume_ref: 'ref', resume_text: 'text' }),
  intakeJob: async (i) => ({ job_text: i.job_text }),
  createRun: async () => {
    throw new Error('not used');
  },
  getRun: async () => ({
    run_id: 'run-1',
    status: 'awaiting_answers',
    questions: [
      {
        requirement_id: 'terraform',
        requirement: 'terraform',
        priority: 'must_have',
        evidence: 'none',
        question: 'Have you used Terraform?',
        role_options: [],
      },
    ],
  }),
  submitAnswers: async () => ({
    resume_object: {
      name: 'Ada',
      contact: {},
      links: [],
      summary: '',
      skills: [],
      experience: [],
      education: [],
      certifications: [],
    },
    changes: [],
    answer_placements: [],
    still_missing: [],
  }),
  retryAnalysis: async () => {
    throw new Error('not used');
  },
  retryWrite: async () => {
    throw new Error('not used');
  },
};

const noop = () => undefined;

function Library() {
  const interviewLink = useInterviewLink();
  return <Link {...interviewLink('run-1')}>Continue</Link>;
}

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

describe('InterviewLauncher', () => {
  it('continues an interview over the current page, then opens the resume', async () => {
    render(
      <MemoryRouter initialEntries={['/resumes']}>
        <InterviewLauncherProvider client={client}>
          <Routes>
            <Route path="/resumes" element={<Library />} />
            <Route path="/resumes/:id" element={<p>The resume</p>} />
          </Routes>
          <Where />
        </InterviewLauncherProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'Continue' }));
    fireEvent.click(
      await screen.findByRole('button', { name: /start interview/i }),
    );
    expect(screen.getByTestId('where').textContent).toBe('/resumes');

    fireEvent.change(screen.getByLabelText(/your answer to question/i), {
      target: { value: 'yes' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generate resume/i }));

    expect(await screen.findByText('The resume')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('retries a failed rewrite from the library without asking anything', async () => {
    const retried: string[] = [];
    const failedClient: TailorClient = {
      ...client,
      getRun: async () => ({
        run_id: 'run-1',
        status: 'failed',
        failure: { step: 'write' },
      }),
      retryWrite: async (runId) => {
        retried.push(runId);
        return client.submitAnswers(runId, { answers: [] }, () => undefined);
      },
    };
    render(
      <MemoryRouter initialEntries={['/resumes']}>
        <InterviewLauncherProvider client={failedClient}>
          <Routes>
            <Route path="/resumes" element={<Library />} />
            <Route path="/resumes/:id" element={<p>The resume</p>} />
          </Routes>
          <Where />
        </InterviewLauncherProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'Continue' }));

    // Straight to the finished resume: no interview, no question.
    expect(await screen.findByText('The resume')).toBeTruthy();
    expect(retried).toEqual(['run-1']);
  });

  /* A follow-up on a finished resume whose first rewrite fails. `stored` says
     whether the server finished it anyway, as when only the connection drops. */
  async function failedFollowUp({ stored }: { stored: boolean }) {
    const sent: unknown[] = [];
    let finished = false;
    const followUpClient: TailorClient = {
      ...client,
      getRun: async () => ({
        ...(await client.getRun('run-1')),
        status: 'done',
        result: await client.submitAnswers('run-1', { answers: [] }, noop),
        ...(finished && { questions: undefined }),
      }),
      submitAnswers: async (runId, req, onDelta) => {
        sent.push(req);
        if (sent.length === 1) {
          finished = stored;
          throw new Error('stream failed');
        }
        return client.submitAnswers(runId, req, onDelta);
      },
    };
    render(
      <MemoryRouter initialEntries={['/resumes']}>
        <InterviewLauncherProvider client={followUpClient}>
          <Routes>
            <Route path="/resumes" element={<Library />} />
            <Route path="/resumes/:id" element={<p>The resume</p>} />
          </Routes>
        </InterviewLauncherProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'Continue' }));
    fireEvent.click(
      await screen.findByRole('button', { name: /start interview/i }),
    );
    fireEvent.change(screen.getByLabelText(/your answer to question/i), {
      target: { value: 'yes' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generate resume/i }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Your resume has not changed.',
    );
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('The resume')).toBeTruthy();
    return sent;
  }

  it('sends the same answers again after a failed follow-up', async () => {
    const sent = await failedFollowUp({ stored: false });
    expect(sent).toEqual([
      { answers: [{ requirement_id: 'terraform', answer: 'yes' }] },
      { answers: [{ requirement_id: 'terraform', answer: 'yes' }] },
    ]);
  });

  it('opens the resume, without a second rewrite, when only the connection was lost', async () => {
    expect(await failedFollowUp({ stored: true })).toHaveLength(1);
  });
});
