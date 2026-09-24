import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { asResumeObject } from '@cvgs/core';
import type {
  Question,
  RoleOption,
  SubmitAnswersRequest,
  TailoredResume,
} from '@cvgs/core';
import { TailorWorkspace } from './TailorWorkspace';
import type {
  AddSourceResult,
  CareerProfileClient,
  TailorClient,
} from '../../api';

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
      </Routes>
    </MemoryRouter>,
  );
}

/** Provide the resume through the dropzone's file input (the only upload path). */
function uploadResume(name = 'cv.txt') {
  const input = document.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;
  fireEvent.change(input, {
    target: { files: [new File(['my resume'], name, { type: 'text/plain' })] },
  });
}

/** Fill the intake form and advance to the interview. */
async function startRun() {
  uploadResume();
  fireEvent.change(screen.getByLabelText('Job description'), {
    target: { value: 'senior SRE' },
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

  it('walks Prepare → Interview → Review with a copy affordance', async () => {
    renderWorkspace();
    await startRun();

    await screen.findByText('Have you used Terraform?');
    expect(currentStepName()).toBe('Interview');

    answerWith('yes, 3 years');

    // Review: ATS-ready doc + match score + copy affordance. This client sends
    // no score event, so the card falls back to the original's — LABELLED as
    // the original's, never as a bare number (#27).
    await screen.findByText('Ada Lovelace');
    expect(
      screen.getByRole('img', { name: /original match score: 50%/i }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: /copy as text/i })).toBeTruthy();

    // The writer's audit: what changed, and what it refused to claim.
    expect(
      screen.getByText('Added Terraform to skills (terraform)'),
    ).toBeTruthy();
    const audit = screen
      .getByText(/still not evidenced/i)
      .closest('.aside-card') as HTMLElement;
    expect(within(audit).getByText('terraform')).toBeTruthy();
  });

  it('briefs the candidate on the job before the first question', async () => {
    renderWorkspace();
    uploadResume();
    fireEvent.change(screen.getByLabelText('Job description'), {
      target: { value: 'senior SRE' },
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

    await screen.findByText('Ada Lovelace');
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

    await screen.findByText('Ada Lovelace');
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

      await screen.findByText('Ada Lovelace');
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

      await screen.findByText('Ada Lovelace');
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

      await screen.findByText('Ada Lovelace');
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

  /*
   * The record only accumulates if a finished run can reach it. The endpoint and
   * the merge review both existed; the review step never offered them, so the
   * record stayed empty for anyone who did not go hunting on another screen.
   */
  describe('adding the finished resume to the career profile', () => {
    async function reachReview(profile?: CareerProfileClient) {
      renderWorkspace(mockClient(), profile ?? mockProfileClient());
      await startRun();
      await screen.findByText('Have you used Terraform?');
      answerWith('yes, 3 years');
      await screen.findByText('Ada Lovelace');
    }

    it('offers it at review', async () => {
      await reachReview();
      expect(screen.getByText(/add to your career profile/i)).toBeTruthy();
      expect(
        screen.getByRole('button', { name: /add this experience/i }),
      ).toBeTruthy();
    });

    it('sends the run and hands off to the merge review', async () => {
      const addSource = vi.fn(async () => ({
        ok: true as const,
        proposal: {
          merge_id: 'merge-1',
          summary: {
            new_entries: 1,
            matched_entries: 0,
            duplicate_bullets: 0,
            new_bullets: 2,
            conflicts: 0,
          },
          conflicts: [],
          source_label: 'Senior SRE',
          expires_at: '2026-08-03T00:00:00.000Z',
        },
      }));
      await reachReview(mockProfileClient(addSource));

      fireEvent.click(
        screen.getByRole('button', { name: /add this experience/i }),
      );

      await screen.findByText(/ready to review/i);
      expect(addSource).toHaveBeenCalledWith({ run_id: 'run-1' });
      // Nothing is written here — the candidate reviews the merge first.
      expect(screen.getByText(/nothing has changed/i)).toBeTruthy();
      expect(
        screen.getByRole('link', { name: /review the changes/i }),
      ).toBeTruthy();
    });

    it('makes the record out of this resume when there is none yet', async () => {
      /*
       * The first tailoring is where most people meet the record. With nothing
       * to merge against, the resume they just made simply becomes it — no
       * proposal, no review, and no dead end telling them to go create one.
       */
      const created: AddSourceResult = {
        ok: true,
        created: {
          owner_id: 'user-1',
          version: 1,
          resume: asResumeObject(tailored.resume_object),
          sources: [],
          provenance: [],
          evidence: [],
          created_at: '2026-08-02T00:00:00.000Z',
          updated_at: '2026-08-02T00:00:00.000Z',
        },
      };
      await reachReview(mockProfileClient(async () => created));

      fireEvent.click(
        screen.getByRole('button', { name: /add this experience/i }),
      );

      expect(
        await screen.findByText(/your career profile is ready/i),
      ).toBeTruthy();
      // And it is honest about what it copied: a resume written for one job.
      expect(screen.getByText(/written for/i)).toBeTruthy();
      expect(
        screen.getByRole('link', { name: /open your career profile/i }),
      ).toBeTruthy();
    });

    it('says the tailored resumes are unaffected when the allowance is spent', async () => {
      const quota: AddSourceResult = { ok: false, reason: 'quota_exceeded' };
      await reachReview(mockProfileClient(async () => quota));

      fireEvent.click(
        screen.getByRole('button', { name: /add this experience/i }),
      );

      expect(
        await screen.findByText(/allowance for adding to your career profile/i),
      ).toBeTruthy();
    });

    it('says the record is untouched when it fails', async () => {
      const failed: AddSourceResult = { ok: false, reason: 'failed' };
      await reachReview(mockProfileClient(async () => failed));

      fireEvent.click(
        screen.getByRole('button', { name: /add this experience/i }),
      );

      expect(
        await screen.findByText(/nothing on your career profile has changed/i),
      ).toBeTruthy();
    });
  });

  it('shows the tailored resume’s score and what it gained (#27)', async () => {
    /*
     * The bug: the review used to show `gap_analyst`'s 50 — the score of the
     * resume the candidate UPLOADED — as the run's result, forever. The number
     * the review leads with must now be the tailored resume's.
     */
    renderWorkspace(mockClient({ scoreAfter: 78 }));
    await startRun();
    await screen.findByText('Have you used Terraform?');
    answerWith('yes, 3 years');
    await screen.findByText('Ada Lovelace');

    expect(
      screen.getByRole('img', { name: /tailored match score: 78%/i }),
    ).toBeTruthy();
    // The movement is the point, so both ends and the gain read as one line.
    const movement = screen.getByText('50%').closest('p');
    expect(movement?.textContent).toContain('50%');
    expect(movement?.textContent).toContain('78%');
    expect(movement?.textContent).toContain('+28 points');
    // And the stale caption is gone.
    expect(screen.queryByText(/before tailoring/i)).toBeNull();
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

    await screen.findByText('Ada Lovelace');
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
            state: { sourceRunId: 'blank-1', jobText: 'SRE at Globex.' },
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

    expect(seen.jobText).toBe('SRE at Globex.');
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
    expect(screen.getByLabelText('Job description')).toBeTruthy();
  });
});
