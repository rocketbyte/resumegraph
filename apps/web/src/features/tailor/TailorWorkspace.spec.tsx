import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { Question, TailoredResume } from '@cvgs/core';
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
  changes: ['Added Terraform to skills (terraform)'],
  still_missing: ['terraform'],
};

function question(id: string, text: string): Question {
  return {
    requirement_id: id,
    requirement: id,
    priority: 'must_have',
    evidence: 'none',
    question: text,
  };
}

interface MockOptions {
  questions?: Question[];
  onSubmit?: () => void;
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
    submitAnswers: async (_id, _req, onDelta, onScore) => {
      onSubmit?.();
      onDelta('drafting…');
      if (scoreAfter != null) onScore?.(scoreAfter);
      return tailored;
    },
    getRun: async () => ({ run_id: 'run-1', status: 'done' }),
  };
}

function renderWorkspace(client: TailorClient = mockClient()) {
  return render(
    <MemoryRouter>
      <TailorWorkspace client={client} />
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
}

/** Answer the live question with `text`. */
function answerWith(text: string) {
  const box = screen.getByLabelText(/your answer to question/i);
  fireEvent.change(box, { target: { value: text } });
  fireEvent.click(
    screen.getByRole('button', { name: /send answer|generate resume/i }),
  );
}

/**
 * The step marked current in the progress rail. The label carries a
 * visually-hidden state suffix, so match on the element, not on exact text.
 */
function currentStepName(): string {
  const step = document.querySelector('li[aria-current="step"]');
  const label = within(step as HTMLElement).getByText(
    /^(Upload|Interview|Review)$/,
  ).textContent as string;
  return label.replace(/\s*\(.*\)$/, ''); // drop the visually-hidden state suffix
}

describe('TailorWorkspace', () => {
  it('starts on the Upload step', () => {
    renderWorkspace();
    expect(currentStepName()).toBe('Upload');
  });

  it('walks Upload → Interview → Review with a copy affordance', async () => {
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

  it('shows the target job the run analyzed', async () => {
    renderWorkspace();
    await startRun();

    await screen.findByText('Have you used Terraform?');
    expect(screen.getByText('Senior SRE')).toBeTruthy();
    expect(screen.getByText(/Delta Tech/)).toBeTruthy();
    expect(screen.getByText('Kubernetes')).toBeTruthy();
  });

  it('keeps answered questions visible and numbers every question', async () => {
    renderWorkspace(
      mockClient({
        questions: [
          question('terraform', 'Have you used Terraform?'),
          question('k8s', 'Tell me about Kubernetes at scale.'),
        ],
      }),
    );
    await startRun();

    await screen.findByText('Have you used Terraform?');
    expect(screen.getAllByText('Question 1 of 2').length).toBeGreaterThan(0);

    answerWith('yes, 3 years');

    // The second question is live…
    await screen.findByText('Tell me about Kubernetes at scale.');
    expect(screen.getAllByText('Question 2 of 2').length).toBeGreaterThan(0);
    // …and the first exchange is still on screen, question and answer both.
    expect(screen.getByText('Have you used Terraform?')).toBeTruthy();
    expect(screen.getByText('yes, 3 years')).toBeTruthy();
    expect(screen.getByText('Question 1 of 2')).toBeTruthy();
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
