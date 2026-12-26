import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  AssessmentPaper,
  AssessmentResultView,
  GradeAssessmentRequest,
  GradeAssessmentResponse,
} from '@resumegraph/core';
import {
  AssessmentRequestError,
  type AssessmentsClient,
} from '../../api/assessments.js';
import { AssessmentFlow } from './AssessmentFlow.js';

const paper: AssessmentPaper = {
  id: 'paper-1',
  topic: 'Kubernetes',
  questions: [
    {
      i: 0,
      prompt: 'What schedules pods onto nodes?',
      options: ['kubelet', 'kube-scheduler', 'etcd'],
      kind: 'single',
      level: 1,
    },
    {
      i: 1,
      prompt: 'Which object keeps a set of pods running?',
      options: ['ReplicaSet', 'ConfigMap', 'Secret'],
      kind: 'single',
      level: 2,
    },
  ],
};

const result: AssessmentResultView = {
  topic: 'Kubernetes',
  attempts: 1,
  best: {
    score: 1,
    total: 2,
    percent: 50,
    taken_at: '2026-10-27T10:00:00Z',
    duration_s: 40,
  },
  latest: {
    score: 1,
    total: 2,
    percent: 50,
    taken_at: '2026-10-27T10:00:00Z',
    duration_s: 40,
    attempt_id: 'a',
  },
  public: false,
  updated_at: '2026-10-27T10:00:00Z',
} as AssessmentResultView;

function graded(request: GradeAssessmentRequest): GradeAssessmentResponse {
  return {
    score: 1,
    total: 2,
    percent: 50,
    band: 'good',
    by_level: {
      easy: { score: 1, total: 1 },
      medium: { score: 0, total: 1 },
      hard: { score: 0, total: 0 },
    },
    duration_s: request.duration_s,
    review: [
      { i: 0, correct: true, chosen: 1, answer: 1, explanation: '' },
      {
        i: 1,
        correct: false,
        chosen: request.answers[1],
        answer: 0,
        explanation: 'ReplicaSets keep replicas.',
      },
    ],
    result,
  };
}

function fakeClient(overrides: Partial<AssessmentsClient> = {}) {
  return {
    list: vi.fn(async () => ({
      has_profile: true,
      topics: [
        {
          topic: 'Kubernetes',
          slug: 'kubernetes',
          kind: 'technical' as const,
          in_profile: true,
          result: null,
        },
      ],
    })),
    prepare: vi.fn(async () => ({
      status: 'ready' as const,
      topic: 'Kubernetes',
      paper,
      result: null,
    })),
    grade: vi.fn(async (request: GradeAssessmentRequest) => graded(request)),
    setPublic: vi.fn(async (_slug: string, isPublic: boolean) => ({
      ...result,
      public: isPublic,
    })),
    remove: vi.fn(async () => undefined),
    ...overrides,
  } satisfies AssessmentsClient;
}

function Flow({
  client,
  taking,
}: {
  client: AssessmentsClient;
  taking: boolean;
}) {
  const { slug = '' } = useParams();
  return <AssessmentFlow client={client} slug={slug} taking={taking} />;
}

function open(client: AssessmentsClient, path = '/assessments/kubernetes') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/assessments" element={<p>All assessments</p>} />
        <Route
          path="/assessments/:slug"
          element={<Flow client={client} taking={false} />}
        />
        <Route
          path="/assessments/:slug/take"
          element={<Flow client={client} taking />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

async function begin(client: AssessmentsClient) {
  const view = open(client);
  fireEvent.click(
    await screen.findByRole('button', { name: /Start assessment/ }),
  );
  return view;
}

afterEach(() => sessionStorage.clear());

describe('taking an assessment (#146)', () => {
  it('runs from the topic page through every question to a score', async () => {
    const client = fakeClient();
    await begin(client);

    expect(await screen.findByText('Question 1 of 2')).toBeTruthy();
    expect(screen.getByRole('timer')).toBeTruthy();
    const next = screen.getByRole('button', { name: /Next/ });
    expect(next.hasAttribute('disabled')).toBe(true);

    fireEvent.click(screen.getByRole('radio', { name: /kube-scheduler/ }));
    fireEvent.click(await next);
    fireEvent.click(await screen.findByRole('radio', { name: /ConfigMap/ }));
    fireEvent.click(screen.getByRole('button', { name: /Finish/ }));

    expect(
      await screen.findByRole('heading', { name: 'Good foundation' }),
    ).toBeTruthy();
    expect(screen.getByText('1 of 2 correct')).toBeTruthy();
    expect(client.grade).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: 'kubernetes',
        assessment_id: 'paper-1',
        answers: [1, 1],
      }),
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Review your answers' }),
    );
    expect(screen.getByText('ReplicaSets keep replicas.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Back to Kubernetes' }));
    expect(await screen.findByText('Best 50% · Latest 50%')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Retake/ })).toBeTruthy();
  });

  it('asks for questions only on Start, and shows them being built', async () => {
    const prepare = vi.fn<AssessmentsClient['prepare']>().mockResolvedValue({
      status: 'pending',
      topic: 'Kubernetes',
      job_id: 'job-1',
      retry_after_s: 6,
      result: null,
    });
    const client = fakeClient({ prepare });
    open(client);

    expect(
      await screen.findByRole('heading', { name: 'Kubernetes' }),
    ).toBeTruthy();
    expect(prepare).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Start assessment/ }));
    expect(await screen.findByText('Building your questions…')).toBeTruthy();
    expect(prepare).toHaveBeenCalledWith('kubernetes', 'en', undefined);
  });

  it('asks for the next questions on a retake', async () => {
    const client = fakeClient();
    await begin(client);
    fireEvent.click(
      await screen.findByRole('radio', { name: /kube-scheduler/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    fireEvent.click(await screen.findByRole('radio', { name: /ReplicaSet/ }));
    fireEvent.click(screen.getByRole('button', { name: /Finish/ }));

    fireEvent.click(await screen.findByRole('button', { name: /Retake/ }));
    expect(await screen.findByText('Question 1 of 2')).toBeTruthy();
    expect(client.prepare).toHaveBeenCalledTimes(2);
  });

  it('keeps the answers when scoring fails, and retries the same attempt', async () => {
    const grade = vi
      .fn<AssessmentsClient['grade']>()
      .mockRejectedValueOnce(new AssessmentRequestError('service', 30))
      .mockImplementation(async (request) => graded(request));
    await begin(fakeClient({ grade }));

    fireEvent.click(
      await screen.findByRole('radio', { name: /kube-scheduler/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    fireEvent.click(await screen.findByRole('radio', { name: /ReplicaSet/ }));
    fireEvent.click(screen.getByRole('button', { name: /Finish/ }));

    expect(await screen.findByText(/couldn’t score your answers/)).toBeTruthy();
    expect(
      (screen.getByRole('radio', { name: /ReplicaSet/ }) as HTMLInputElement)
        .checked,
    ).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
    expect(
      await screen.findByRole('heading', { name: 'Good foundation' }),
    ).toBeTruthy();
    const [first, second] = grade.mock.calls.map(([request]) => request);
    expect(second.attempt_id).toBe(first.attempt_id);
    expect(second.answers).toEqual([1, 0]);
  });

  it('says when to try again at the daily limit, keeping the answers', async () => {
    const grade = vi
      .fn<AssessmentsClient['grade']>()
      .mockRejectedValue(new AssessmentRequestError('rate_limited', 7200));
    await begin(fakeClient({ grade }));
    fireEvent.click(
      await screen.findByRole('radio', { name: /kube-scheduler/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    fireEvent.click(await screen.findByRole('radio', { name: /ReplicaSet/ }));
    fireEvent.click(screen.getByRole('button', { name: /Finish/ }));

    const alert = await screen.findByText(/more assessments in 2 hours/i);
    expect(alert.textContent).toMatch(/answers are still here/i);
    expect(screen.queryByRole('link', { name: /plans/i })).toBeNull();
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy();
  });

  it('resumes an attempt after a reload', async () => {
    const client = fakeClient();
    const first = await begin(client);
    fireEvent.click(
      await screen.findByRole('radio', { name: /kube-scheduler/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    await screen.findByText('Question 2 of 2');
    first.unmount();

    open(client, '/assessments/kubernetes/take');
    expect(await screen.findByText('Question 2 of 2')).toBeTruthy();
    expect(client.prepare).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await screen.findByText('Question 1 of 2');
    const chosen = await screen.findByRole('radio', { name: /kube-scheduler/ });
    expect((chosen as HTMLInputElement).checked).toBe(true);
  });

  it('publishes a score to the public resume only when switched on', async () => {
    const client = fakeClient();
    await begin(client);
    fireEvent.click(
      await screen.findByRole('radio', { name: /kube-scheduler/ }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    fireEvent.click(await screen.findByRole('radio', { name: /ReplicaSet/ }));
    fireEvent.click(screen.getByRole('button', { name: /Finish/ }));

    const toggle = await screen.findByRole('switch', {
      name: 'Show on my public resume',
    });
    expect(client.setPublic).not.toHaveBeenCalled();
    fireEvent.click(await toggle);
    expect(client.setPublic).toHaveBeenCalledWith('kubernetes', true);
  });
});
