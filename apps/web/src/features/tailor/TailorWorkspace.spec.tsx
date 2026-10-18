import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
  act,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type {
  Question,
  RoleOption,
  SubmitAnswersRequest,
  TailoredResume,
} from '@cvgs/core';
import { TailorWorkspace } from './TailorWorkspace';
import type {
  ApplicationClient,
  CareerProfileClient,
  TailorClient,
} from '../../api';
import { DocumentLinksProvider } from '../applications/documentLinks';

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
const GLOBEX: RoleOption = {
  role_key: 'globex|engineer|2018-01|2021-02',
  company: 'Globex',
  title: 'Engineer',
  start: '2018-01',
  end: '2021-02',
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

interface MockOptions {
  questions?: Question[];
  onSubmit?: (request: SubmitAnswersRequest) => void;
  /** The tailored resume's match the stream reports (#27); omit for none. */
  scoreAfter?: number;
}

function mockClient({
  questions,
  onSubmit,
  scoreAfter,
}: MockOptions = {}): TailorClient {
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
        keywords: ['Terraform', 'Kubernetes'],
      },
    }),
    submitAnswers: async (_id, req, onDelta, onScore) => {
      onSubmit?.(req);
      onDelta('drafting…');
      if (scoreAfter != null) onScore?.(scoreAfter);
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

/** A career-record client that accepts the run, unless told otherwise. */
function mockProfileClient(
  addSource: CareerProfileClient['addSource'] = async () => ({
    ok: true,
    proposal: {
      merge_id: 'merge-1',
      summary: {
        new_entries: 1,
        matched_entries: 0,
        duplicate_bullets: 0,
        new_bullets: 2,
        new_details: 0,
        conflicts: 0,
      },
      conflicts: [],
      source_label: 'Senior SRE',
      expires_at: '2026-08-03T00:00:00.000Z',
    },
  }),
): CareerProfileClient {
  return {
    getCareerProfile: async () => null,
    putCareerProfile: async () => ({
      ok: false,
      reason: 'conflict',
      currentVersion: 1,
    }),
    deleteCareerProfile: async () => undefined,
    addSource,
    applyMerge: async () => {
      throw new Error('not used');
    },
    discardMerge: async () => undefined,
  };
}

/** Where a finished interview lands: the resume's own page. */
function SavedStub() {
  const { id } = useParams();
  return <p>Saved resume {id}</p>;
}

function renderWorkspace(
  client: TailorClient = mockClient(),
  profileClient: CareerProfileClient = mockProfileClient(),
  path = '/resumes/new',
) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/resumes/new"
          element={
            <TailorWorkspace client={client} profileClient={profileClient} />
          }
        />
        <Route
          path="/resumes/:id/interview"
          element={
            <TailorWorkspace client={client} profileClient={profileClient} />
          }
        />
        <Route path="/resumes/:id" element={<SavedStub />} />
      </Routes>
    </MemoryRouter>,
  );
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

/** Fill the intake form and advance to the interview. */
async function startRun() {
  await uploadResume();
  fireEvent.change(screen.getByLabelText('Job posting'), {
    target: { value: POSTING },
  });
  fireEvent.click(
    screen.getByRole('button', { name: /continue to interview/i }),
  );
  await beginInterview();
}

/** Leave the briefing for the first question. */
async function beginInterview() {
  fireEvent.click(
    await screen.findByRole('button', { name: /start interview/i }),
  );
}

/** Answer the live question with `text`. */
function answerWith(text: string) {
  const box = screen.getByLabelText(/your answer to question/i);
  fireEvent.change(box, { target: { value: text } });
  fireEvent.click(
    screen.getByRole('button', { name: /next question|generate resume/i }),
  );
}

/**
 * The step marked current in the progress rail. The label carries a
 * visually-hidden state suffix, so match on the element, not on exact text.
 */
function currentStepName(): string {
  const step = document.querySelector('li[aria-current="step"]');
  const label = within(step as HTMLElement).getByText(
    /^(Prepare|Interview|Review)$/,
  ).textContent as string;
  return label.replace(/\s*\(.*\)$/, ''); // drop the visually-hidden state suffix
}

describe('TailorWorkspace', () => {
  it('starts on the Prepare step', () => {
    /*
     * Named for the stage, not an input: the step covers both the resume and
     * the posting, and only the posting is always required — so any
     * input-shaped label is wrong in one path or another.
     */
    renderWorkspace();
    expect(currentStepName()).toBe('Prepare');
  });

  it('walks Prepare → Interview, then opens the written resume', async () => {
    renderWorkspace();
    await startRun();

    await screen.findByText('Have you used Terraform?');
    expect(currentStepName()).toBe('Interview');

    answerWith('yes, 3 years');

    expect(await screen.findByText('Saved resume run-1')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('briefs the candidate on the job before the first question', async () => {
    renderWorkspace();
    await uploadResume();
    fireEvent.change(screen.getByLabelText('Job posting'), {
      target: { value: POSTING },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(/close the gaps for Senior SRE/),
    ).toBeTruthy();
    expect(within(dialog).getByText(/Delta Tech/)).toBeTruthy();
    expect(within(dialog).getByText('Kubernetes')).toBeTruthy();
    expect(within(dialog).queryByText('Have you used Terraform?')).toBeNull();

    await beginInterview();
    expect(within(dialog).getByText('Have you used Terraform?')).toBeTruthy();
  });

  it('numbers every question and goes back to an answer to change it', async () => {
    const onSubmit = vi.fn();
    renderWorkspace(
      mockClient({
        questions: [
          question('terraform', 'Have you used Terraform?'),
          question('k8s', 'Tell me about Kubernetes at scale.'),
        ],
        onSubmit,
      }),
    );
    await startRun();

    await screen.findByText('Have you used Terraform?');
    expect(screen.getByText('Question 1 of 2')).toBeTruthy();
    answerWith('yes, 3 years');

    await screen.findByText('Tell me about Kubernetes at scale.');
    expect(screen.getByText('Question 2 of 2')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^back$/i }));
    await screen.findByText('Have you used Terraform?');
    const box = screen.getByLabelText(
      /your answer to question 1/i,
    ) as HTMLTextAreaElement;
    expect(box.value).toBe('yes, 3 years');

    answerWith('yes, 5 years');
    await screen.findByText('Tell me about Kubernetes at scale.');
    answerWith('ran a 200-node cluster');

    await screen.findByText('Saved resume run-1');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0].answers[0].answer).toBe('yes, 5 years');
  });

  it('asks before leaving mid-way and keeps the answer when staying', async () => {
    renderWorkspace();
    await startRun();
    await screen.findByText('Have you used Terraform?');
    const answer = () =>
      screen.getByLabelText(/your answer to question/i) as HTMLTextAreaElement;
    fireEvent.change(answer(), { target: { value: 'half an answer' } });

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByText('Leave the interview?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /keep answering/i }));
    expect(answer().value).toBe('half an answer');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: /leave for now/i }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      screen.getByRole('button', { name: /open the interview/i }),
    ).toBeTruthy();
  });

  it('submits every answer in exactly one request', async () => {
    const onSubmit = vi.fn();
    renderWorkspace(
      mockClient({
        questions: [
          question('terraform', 'Have you used Terraform?'),
          question('k8s', 'Tell me about Kubernetes at scale.'),
        ],
        onSubmit,
      }),
    );
    await startRun();

    await screen.findByText('Have you used Terraform?');
    answerWith('yes, 3 years');

    await screen.findByText('Tell me about Kubernetes at scale.');
    expect(onSubmit).not.toHaveBeenCalled(); // no per-answer round trip

    answerWith('ran a 200-node cluster');

    await screen.findByText('Saved resume run-1');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  /*
   * Where an answered experience happened. The interview is the only moment the
   * candidate is present to say, and the writer — and then the career record —
   * both act on what they say here.
   */
  describe('placing an answer at a role', () => {
    const withRoles = (onSubmit?: (r: SubmitAnswersRequest) => void) =>
      mockClient({
        questions: [
          question('terraform', 'Have you used Terraform?', [ACME, GLOBEX]),
        ],
        onSubmit,
      });

    it('will not send an answer until the candidate says where it happened', async () => {
      renderWorkspace(withRoles());
      await startRun();
      await screen.findByText('Have you used Terraform?');

      fireEvent.change(screen.getByLabelText(/your answer to question/i), {
        target: { value: 'ran a 200-node cluster' },
      });

      // Answered, but unplaced: the product does not choose the job for them.
      const send = screen.getByRole('button', { name: /generate resume/i });
      expect(send.hasAttribute('disabled')).toBe(true);

      fireEvent.click(screen.getByLabelText(/Senior Engineer — Acme Corp/));
      expect(send.hasAttribute('disabled')).toBe(false);
    });

    it('sends the role the candidate named', async () => {
      const onSubmit = vi.fn();
      renderWorkspace(withRoles(onSubmit));
      await startRun();
      await screen.findByText('Have you used Terraform?');

      fireEvent.change(screen.getByLabelText(/your answer to question/i), {
        target: { value: 'ran a 200-node cluster' },
      });
      fireEvent.click(screen.getByLabelText(/Senior Engineer — Acme Corp/));
      fireEvent.click(screen.getByRole('button', { name: /generate resume/i }));

      await screen.findByText('Saved resume run-1');
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit.mock.calls[0][0].answers[0]).toEqual({
        requirement_id: 'terraform',
        answer: 'ran a 200-node cluster',
        attribution: { kind: 'roles', role_keys: [ACME.role_key] },
      });
    });

    it('sends both roles when the work spanned two jobs', async () => {
      const onSubmit = vi.fn();
      renderWorkspace(withRoles(onSubmit));
      await startRun();
      await screen.findByText('Have you used Terraform?');

      fireEvent.change(screen.getByLabelText(/your answer to question/i), {
        target: { value: 'at both, actually' },
      });
      fireEvent.click(screen.getByLabelText(/Senior Engineer — Acme Corp/));
      fireEvent.click(screen.getByLabelText(/Engineer — Globex/));
      fireEvent.click(screen.getByRole('button', { name: /generate resume/i }));

      await screen.findByText('Saved resume run-1');
      expect(onSubmit.mock.calls[0][0].answers[0].attribution).toEqual({
        kind: 'roles',
        role_keys: [ACME.role_key, GLOBEX.role_key],
      });
    });

    it('lets the candidate say it happened at no listed job', async () => {
      const onSubmit = vi.fn();
      renderWorkspace(withRoles(onSubmit));
      await startRun();
      await screen.findByText('Have you used Terraform?');

      fireEvent.change(screen.getByLabelText(/your answer to question/i), {
        target: { value: 'on an open-source project' },
      });
      fireEvent.click(screen.getByLabelText(/Outside work/));
      fireEvent.click(screen.getByRole('button', { name: /generate resume/i }));

      await screen.findByText('Saved resume run-1');
      expect(onSubmit.mock.calls[0][0].answers[0].attribution).toEqual({
        kind: 'outside_work',
      });
    });

    it('does not ask a candidate with no record where it happened', async () => {
      // Nothing to choose from, so the question would have one possible answer.
      renderWorkspace();
      await startRun();
      await screen.findByText('Have you used Terraform?');

      expect(screen.queryByText(/where did you do this/i)).toBeNull();
      fireEvent.change(screen.getByLabelText(/your answer to question/i), {
        target: { value: 'yes, 3 years' },
      });
      expect(
        screen
          .getByRole('button', { name: /generate resume/i })
          .hasAttribute('disabled'),
      ).toBe(false);
    });
  });
});

/*
 * Walking away mid-interview used to lose the run: the questions lived only in
 * the create-run response, so a navigation elsewhere stranded a run that had
 * already spent an allowance.
 */
describe('picking an unfinished interview back up', () => {
  const waiting = {
    run_id: 'run-1',
    status: 'awaiting_answers' as const,
    match_score: 58,
    questions: [question('terraform', 'Have you used Terraform?')],
    job: {
      title: 'Senior SRE',
      company: 'Delta Tech',
      seniority: 'senior',
      keywords: ['Terraform'],
    },
  };

  it('opens on the interview, not on Upload', async () => {
    const client: TailorClient = {
      ...mockClient(),
      getRun: async () => waiting,
    };
    renderWorkspace(client, mockProfileClient(), '/resumes/run-1/interview');

    await beginInterview();
    expect(await screen.findByText('Have you used Terraform?')).toBeTruthy();
    expect(currentStepName()).toBe('Interview');
    // The posting it was analyzed against comes back with it.
    expect(screen.getByText('Senior SRE')).toBeTruthy();
  });

  it('submits against the run it resumed, not a new one', async () => {
    const onSubmit = vi.fn();
    const client: TailorClient = {
      ...mockClient({ onSubmit }),
      getRun: async () => waiting,
    };
    renderWorkspace(client, mockProfileClient(), '/resumes/run-1/interview');

    await beginInterview();
    await screen.findByText('Have you used Terraform?');
    answerWith('yes, 3 years');

    await screen.findByText('Saved resume run-1');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('says so rather than stranding the candidate on an empty interview', async () => {
    // Finished with nothing left to ask, failed, or still analyzing: there is
    // nothing to answer. QUESTIONS decide it, not status.
    const client: TailorClient = {
      ...mockClient(),
      getRun: async () => ({ run_id: 'run-1', status: 'done' }),
    };
    renderWorkspace(client, mockProfileClient(), '/resumes/run-1/interview');

    expect(await screen.findByText(/no questions waiting/i)).toBeTruthy();
  });

  it('answers a finished resume’s follow-up gaps through the same step', async () => {
    /*
     * A gap the writer reported and nobody was asked about is answered here,
     * because it is the same act as the first interview: telling the product
     * something it could not find. Requiring `awaiting_answers` was the same
     * test as "has questions" only while questions existed mid-interview alone.
     */
    const client: TailorClient = {
      ...mockClient(),
      getRun: async () => ({
        run_id: 'run-1',
        status: 'done',
        match_score: 55,
        match_score_after: 72,
        questions: [question('terraform', 'Have you used Terraform?')],
      }),
    };
    renderWorkspace(client, mockProfileClient(), '/resumes/run-1/interview');

    await beginInterview();
    expect(await screen.findByText('Have you used Terraform?')).toBeTruthy();
  });
});

/**
 * Tailoring started from a document in the library.
 *
 * The library card can only supply one thing the flow does not already have —
 * which job — so it asks for that and hands the rest here. What is worth
 * guarding is that the run is actually built from the document whose card was
 * pressed, rather than from the career record or from nothing.
 */
describe('tailoring a document from the library', () => {
  const SAVED = {
    run_id: 'blank-1',
    status: 'done' as const,
    result: {
      ...tailored,
      resume_object: {
        ...tailored.resume_object,
        summary: 'Wrote this one myself.',
      },
    },
  };

  function handoffClient(seen: { resumeText?: string; jobText?: string }) {
    const client = mockClient();
    return {
      ...client,
      getRun: async () => SAVED,
      intakeResume: async (input: { resume_text?: string }) => {
        seen.resumeText = input.resume_text;
        return { resume_ref: 'ref', resume_text: input.resume_text ?? '' };
      },
      intakeJob: async (i: { job_text: string }) => {
        seen.jobText = i.job_text;
        return { job_text: i.job_text };
      },
    } as TailorClient;
  }

  const renderHandoff = (client: TailorClient) =>
    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/resumes/new',
            state: { sourceRunId: 'blank-1', jobText: POSTING },
          },
        ]}
      >
        <Routes>
          <Route
            path="/resumes/new"
            element={
              <TailorWorkspace
                client={client}
                profileClient={mockProfileClient()}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

  it('tailors from the document that was handed over, not the record', async () => {
    const seen: { resumeText?: string; jobText?: string } = {};
    renderHandoff(handoffClient(seen));

    /* Straight past Prepare: the two things that step asks for both arrived
       with the navigation. */
    await beginInterview();
    expect(await screen.findByText('Have you used Terraform?')).toBeTruthy();

    expect(seen.jobText).toBe(POSTING);
    /* The candidate's OWN words, serialized from the saved document — not
       `undefined`, which the server reads as "tailor from my career record". */
    expect(seen.resumeText).toContain('Wrote this one myself.');
  });

  it('starts the run once, not once per render', async () => {
    /* `start` moves the phase, which re-renders this component — so the guard
       has to be a ref rather than the effect's dependencies. */
    const seen: { resumeText?: string; jobText?: string } = {};
    const client = handoffClient(seen);
    const createRun = vi.fn(client.createRun);
    renderHandoff({ ...client, createRun } as TailorClient);

    await beginInterview();
    expect(createRun).toHaveBeenCalledTimes(1);
  });

  it('leaves the intake step alone when there is no handoff', async () => {
    /* The ordinary entry to this screen still asks for both, rather than
       starting something on the strength of empty router state. */
    renderWorkspace();
    expect(
      await screen.findByRole('region', { name: 'Resume and job intake' }),
    ).toBeTruthy();
    expect(screen.getByLabelText('Job posting')).toBeTruthy();
  });
});

describe('tailoring for a tracked application (#125)', () => {
  it("starts from the application's posting and does not send it back", async () => {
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
                <TailorWorkspace
                  client={{ ...base, createRun, intakeJob }}
                  profileClient={mockProfileClient()}
                />
              }
            />
          </Routes>
        </DocumentLinksProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/From your Globex application/),
    ).toBeTruthy();
    await waitFor(() =>
      expect(
        (screen.getByLabelText('Job posting') as HTMLTextAreaElement).value,
      ).toBe(POSTING),
    );
    await uploadResume();
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );

    await waitFor(() =>
      expect(createRun).toHaveBeenCalledWith({
        resume_text: 'text',
        application_id: 'a1',
      }),
    );
    expect(intakeJob).not.toHaveBeenCalled();
  });
});
