import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { MotionGlobalConfig } from 'motion/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type {
  CreateRunResponse,
  Question,
  RoleOption,
  SubmitAnswersRequest,
  TailoredResume,
} from '@resumegraph/core';
import type {
  ApplicationClient,
  CareerProfileClient,
  ResumeClient,
  TailorClient,
} from '../../api';
import { DocumentLinksProvider } from '../applications/documentLinks';
import TailorWizard from './TailorWizard';

/*
 * Motion's timing is not what these tests are about: no animation, and the
 * reader prefers reduced motion, so the wizard's own pauses (the requirements
 * parting, the resume assembling) collapse as they do for such a reader.
 */
beforeAll(() => {
  MotionGlobalConfig.skipAnimations = true;
  window.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
});

const POSTING =
  'Senior SRE at Globex. Requirements: 5+ years running Kubernetes in production, Terraform, on-call ownership, incident reviews, and observability with Prometheus and Grafana. Nice to have: Go, AWS, and calm during outages.';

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
  changes: ['Added Terraform to skills (terraform)'],
  answer_placements: [],
  still_missing: ['terraform'],
};

const ACME: RoleOption = {
  role_key: 'acme|senior engineer|2021-03|Present',
  company: 'Acme Corp',
  title: 'Senior Engineer',
  start: '2021-03',
  end: 'Present',
};

function question(
  id: string,
  text: string,
  role_options: RoleOption[] = [],
): Question {
  return {
    requirement_id: id,
    requirement: id,
    priority: 'must_have',
    evidence: 'none',
    question: text,
    role_options,
  };
}

function mockClient({
  questions,
  requirements,
  onSubmit,
}: {
  questions?: Question[];
  requirements?: CreateRunResponse['requirements'];
  onSubmit?: (request: SubmitAnswersRequest) => void;
} = {}): TailorClient {
  return {
    intakeResume: async () => ({ resume_ref: 'ref', resume_text: 'text' }),
    intakeJob: async (i) => ({ job_text: i.job_text }),
    createRun: async () => ({
      run_id: 'run-1',
      match_score: 50,
      questions: questions ?? [
        question('terraform', 'Have you used Terraform?'),
      ],
      job: {
        title: 'Senior SRE',
        company: 'Delta Tech',
        seniority: 'senior',
        keywords: ['Terraform'],
      },
      ...(requirements && { requirements }),
    }),
    submitAnswers: async (_id, req, onDelta) => {
      onSubmit?.(req);
      onDelta('{"resume_object":');
      return tailored;
    },
    getRun: async () => ({ run_id: 'run-1', status: 'done' }),
    retryAnalysis: async () => {
      throw new Error('not used');
    },
    retryWrite: async () => {
      throw new Error('not used');
    },
  };
}

const noRecord = {
  getCareerProfile: async () => null,
} as unknown as CareerProfileClient;

const resumes = {
  putPresentation: vi.fn(async () => ({})),
} as unknown as ResumeClient;

/** Where the finished wizard lands: the resume's own page. */
function SavedStub() {
  const { id } = useParams();
  return <p>Saved resume {id}</p>;
}

function renderWizard(
  client: TailorClient = mockClient(),
  path: string | { pathname: string; state: unknown } = '/resumes/new',
) {
  const wizard = (
    <TailorWizard
      client={client}
      profileClient={noRecord}
      resumeClient={resumes}
    />
  );
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/resumes/new" element={wizard} />
        <Route path="/resumes/:id/interview" element={wizard} />
        <Route path="/resumes/:id" element={<SavedStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function uploadResume() {
  const input = document.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;
  await act(async () => {
    fireEvent.change(input, {
      target: {
        files: [new File(['my resume'], 'cv.txt', { type: 'text/plain' })],
      },
    });
  });
}

/** Resume → Job → start, then past the analysis to the first question. */
async function reachCoaching() {
  await uploadResume();
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  fireEvent.change(await screen.findByLabelText('Job posting'), {
    target: { value: POSTING },
  });
  fireEvent.click(screen.getByRole('button', { name: /analyze my fit/i }));
  fireEvent.click(
    await screen.findByRole(
      'button',
      { name: 'Start the questions' },
      { timeout: 3000 },
    ),
  );
  await screen.findByRole('textbox', { name: /your answer to question/i });
}

function answerWith(text: string) {
  fireEvent.change(
    screen.getByRole('textbox', { name: /your answer to question/i }),
    {
      target: { value: text },
    },
  );
  fireEvent.click(
    screen.getByRole('button', { name: /next question|write my resume/i }),
  );
}

/** Past the assembly to the template, and out to the resume. */
async function finish() {
  fireEvent.click(
    await screen.findByRole(
      'button',
      { name: /open my resume/i },
      { timeout: 5000 },
    ),
  );
}

describe('the tailor wizard', () => {
  // The first test also pays for loading the template renderer.
  it(
    'walks from the resume to the written resume',
    { timeout: 30_000 },
    async () => {
      renderWizard();
      await reachCoaching();
      await screen.findByText('Have you used Terraform?');
      answerWith('yes, 3 years');

      await finish();
      expect(await screen.findByText('Saved resume run-1')).toBeTruthy();
    },
  );

  it('shows the resume as it is written, and starts over with a second draft', async () => {
    const written = (summary: string, title: string) =>
      `{"resume_object":{"name":"Ada Lovelace","summary":"${summary}","experience":[{"title":"${title}","company":"Acme","bullets":["Kept it up"`;
    let write: (text: string) => void = () => undefined;
    let restart: () => void = () => undefined;
    renderWizard({
      ...mockClient(),
      submitAnswers: (_id, _req, onDelta, _onScore, onRestart) => {
        write = onDelta;
        restart = () => onRestart?.();
        return new Promise(() => undefined);
      },
    });
    await reachCoaching();
    answerWith('yes, 3 years');
    await screen.findByText(/we.re writing|writing your resume/i);

    act(() => write(written('First draft', 'First title')));
    expect(await screen.findByText('First draft')).toBeTruthy();
    expect(screen.getByText(/First title/)).toBeTruthy();

    // Seconds may pass before the second draft's first words.
    act(() => restart());
    await waitFor(() => expect(screen.queryByText('First draft')).toBeNull());
    expect(screen.queryByText(/First title/)).toBeNull();

    act(() => write('{"resume_object":{"name":"Ada Lovelace","summary":"Sec'));

    act(() => write('ond draft","experience":['));
    expect(await screen.findByText('Second draft')).toBeTruthy();
    expect(screen.queryByText(/First title/)).toBeNull();
  });

  it('will not start without a posting', async () => {
    renderWizard();
    await uploadResume();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    const start = await screen.findByRole('button', {
      name: /analyze my fit/i,
    });
    expect(start.hasAttribute('disabled')).toBe(true);
  });

  it('shows what the resume meets, partly meets and misses', async () => {
    renderWizard(
      mockClient({
        requirements: [
          {
            id: 'k8s',
            text: 'Run Kubernetes',
            priority: 'must_have',
            evidence: 'strong',
          },
          {
            id: 'go',
            text: 'Write Go',
            priority: 'nice_to_have',
            evidence: 'partial',
          },
          {
            id: 'tf',
            text: 'Use Terraform',
            priority: 'must_have',
            evidence: 'none',
          },
        ],
      }),
    );
    await uploadResume();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.change(await screen.findByLabelText('Job posting'), {
      target: { value: POSTING },
    });
    fireEvent.click(screen.getByRole('button', { name: /analyze my fit/i }));
    fireEvent.click(
      await screen.findByRole(
        'button',
        { name: 'See the details' },
        { timeout: 3000 },
      ),
    );

    const lane = async (name: string) =>
      (
        await screen.findByRole(
          'heading',
          { name: new RegExp(name) },
          { timeout: 3000 },
        )
      ).parentElement as HTMLElement;
    expect((await lane('Already shown')).textContent).toContain(
      'Run Kubernetes',
    );
    expect((await lane('Partly shown')).textContent).toContain('Write Go');
    expect((await lane('Not shown yet')).textContent).toContain(
      'Use Terraform',
    );
  });

  it('numbers the questions, goes back to an answer, and sends them all at once', async () => {
    const onSubmit = vi.fn();
    renderWizard(
      mockClient({
        questions: [
          question('terraform', 'Have you used Terraform?'),
          question('k8s', 'Tell me about Kubernetes at scale.'),
        ],
        onSubmit,
      }),
    );
    await reachCoaching();
    expect(await screen.findByText('Question 1 of 2')).toBeTruthy();
    answerWith('yes, 3 years');
    await screen.findByText('Tell me about Kubernetes at scale.');
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /^back$/i }));
    await screen.findByText('Have you used Terraform?');
    expect(
      (
        screen.getByLabelText(
          /your answer to question 1/i,
        ) as HTMLTextAreaElement
      ).value,
    ).toBe('yes, 3 years');
    answerWith('yes, 5 years');
    await screen.findByText('Tell me about Kubernetes at scale.');
    answerWith('ran a 200-node cluster');

    await finish();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0].answers[0].answer).toBe('yes, 5 years');
  });

  it('leaves a skipped question out of the answers', async () => {
    const onSubmit = vi.fn();
    renderWizard(
      mockClient({
        questions: [
          question('terraform', 'Have you used Terraform?'),
          question('k8s', 'Tell me about Kubernetes at scale.'),
        ],
        onSubmit,
      }),
    );
    await reachCoaching();
    fireEvent.click(
      screen.getByRole('button', { name: "I don't have this experience" }),
    );
    await screen.findByText('Tell me about Kubernetes at scale.');
    answerWith('ran a 200-node cluster');

    await finish();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0].answers).toEqual([
      expect.objectContaining({
        requirement_id: 'k8s',
        answer: 'ran a 200-node cluster',
      }),
    ]);
  });

  it('will not send an answer until the candidate says where it happened', async () => {
    renderWizard(
      mockClient({
        questions: [question('terraform', 'Have you used Terraform?', [ACME])],
      }),
    );
    await reachCoaching();
    fireEvent.change(
      await screen.findByRole('textbox', { name: /your answer to question/i }),
      {
        target: { value: 'ran a 200-node cluster' },
      },
    );
    const send = screen.getByRole('button', { name: /write my resume/i });
    expect(send.hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByLabelText(/Senior Engineer — Acme Corp/));
    expect(send.hasAttribute('disabled')).toBe(false);
  });

  it('asks before leaving once the run has started, and staying keeps the answer', async () => {
    renderWizard();
    await reachCoaching();
    const box = () =>
      screen.getByRole('textbox', {
        name: /your answer to question/i,
      }) as HTMLTextAreaElement;
    fireEvent.change(
      await screen.findByRole('textbox', { name: /your answer to question/i }),
      {
        target: { value: 'half an answer' },
      },
    );

    fireEvent.click(screen.getByRole('button', { name: /close the wizard/i }));
    expect(await screen.findByText(/stop tailoring for now/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /keep going/i }));
    await waitFor(() =>
      expect(screen.queryByText(/stop tailoring for now/i)).toBeNull(),
    );
    expect(box().value).toBe('half an answer');
  });
});

describe('picking an unfinished interview back up', () => {
  it('submits against the run it resumed, not a new one', async () => {
    const onSubmit = vi.fn();
    const base = mockClient({ onSubmit });
    const createRun = vi.fn(base.createRun);
    renderWizard(
      {
        ...base,
        createRun,
        getRun: async () => ({
          run_id: 'run-1',
          status: 'awaiting_answers',
          match_score: 58,
          questions: [question('terraform', 'Have you used Terraform?')],
        }),
      },
      '/resumes/run-1/interview',
    );
    await screen.findByText('Have you used Terraform?');
    answerWith('yes, 3 years');
    await finish();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(createRun).not.toHaveBeenCalled();
  });

  it('says so rather than stranding the candidate on an empty interview', async () => {
    renderWizard(
      {
        ...mockClient(),
        getRun: async () => ({ run_id: 'run-1', status: 'done' }),
      },
      '/resumes/run-1/interview',
    );
    expect(await screen.findByText(/no questions waiting/i)).toBeTruthy();
  });
});

describe('starting elsewhere', () => {
  it('starts a run from a library document once, not once per render', async () => {
    const base = mockClient();
    const createRun = vi.fn(base.createRun);
    renderWizard(
      {
        ...base,
        createRun,
        getRun: async () => ({
          run_id: 'blank-1',
          status: 'done',
          result: tailored,
        }),
      },
      {
        pathname: '/resumes/new',
        state: { sourceRunId: 'blank-1', jobText: POSTING },
      },
    );
    await screen.findByRole(
      'button',
      { name: 'Start the questions' },
      { timeout: 3000 },
    );
    expect(createRun).toHaveBeenCalledTimes(1);
  });

  it("starts from a tracked application's posting and does not send it back", async () => {
    const base = mockClient();
    const createRun = vi.fn(base.createRun);
    const intakeJob = vi.fn(base.intakeJob);
    const applications = {
      get: vi.fn(async () => ({
        id: 'a1',
        company: 'Globex',
        posting_text: POSTING,
      })),
      documentLinks: vi.fn(async () => []),
    } as unknown as ApplicationClient;

    render(
      <MemoryRouter initialEntries={['/resumes/new?application=a1']}>
        <DocumentLinksProvider client={applications}>
          <Routes>
            <Route
              path="/resumes/new"
              element={
                <TailorWizard
                  client={{ ...base, createRun, intakeJob }}
                  profileClient={noRecord}
                  resumeClient={resumes}
                />
              }
            />
          </Routes>
        </DocumentLinksProvider>
      </MemoryRouter>,
    );
    await uploadResume();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(
      await screen.findByText(/From your Globex application/),
    ).toBeTruthy();
    expect(
      (screen.getByLabelText('Job posting') as HTMLTextAreaElement).value,
    ).toBe(POSTING);
    fireEvent.click(screen.getByRole('button', { name: /analyze my fit/i }));

    await waitFor(() =>
      expect(createRun).toHaveBeenCalledWith({
        resume_text: 'text',
        application_id: 'a1',
      }),
    );
    expect(intakeJob).not.toHaveBeenCalled();
  });
});
