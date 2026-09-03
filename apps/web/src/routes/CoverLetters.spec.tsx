import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type {
  CoverLetterSummary,
  CoverLetterView,
  RunSummary,
} from '@cvgs/core';
import { CoverLetters } from './CoverLetters';
import type { CoverLetterClient, ResumeClient } from '../api';

const doneRun: RunSummary = {
  run_id: 'run-1',
  created_at: '2026-07-20T10:00:00.000Z',
  target_role: 'Staff SRE',
  match_score: 70,
  status: 'done',
};

const view: CoverLetterView = {
  id: 'cl-1',
  run_id: 'run-1',
  created_at: '2026-07-21T10:00:00.000Z',
  target_role: 'Staff SRE',
  letter: {
    recipient: 'Hiring Team',
    greeting: 'Dear Hiring Team,',
    paragraphs: ['I bring real Kubernetes experience.'],
    closing: 'Sincerely,',
    signature: 'Ada Lovelace',
    still_missing: ['terraform'],
  },
};

function stubCover(
  overrides: Partial<CoverLetterClient> = {},
): CoverLetterClient {
  return {
    generateCoverLetter: vi.fn(async (_id, onDelta) => {
      onDelta('drafting…');
      return view;
    }),
    listCoverLetters: async () => [] as CoverLetterSummary[],
    getCoverLetter: async () => view,
    ...overrides,
  };
}

function stubResumes(runs: RunSummary[] = [doneRun]): ResumeClient {
  return {
    listRuns: async () => runs,
    getRun: async () => ({ run_id: 'run-1', status: 'done' }),
    exportPdf: () => Promise.reject(new Error('not stubbed')),
    putPresentation: async () => {
      throw new Error('not used');
    },
  };
}

function renderCover(cover: CoverLetterClient, resumes: ResumeClient) {
  return render(<CoverLetters coverClient={cover} resumeClient={resumes} />);
}

describe('CoverLetters', () => {
  it('generates a letter from a selected resume and renders it', async () => {
    const cover = stubCover();
    renderCover(cover, stubResumes());

    // Choose the tailored resume and generate.
    fireEvent.change(await screen.findByLabelText('Tailored resume'), {
      target: { value: 'run-1' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /generate cover letter/i }),
    );

    // The streamed letter renders with its grounding audit.
    expect(await screen.findByText('Dear Hiring Team,')).toBeTruthy();
    expect(
      screen.getByText('I bring real Kubernetes experience.'),
    ).toBeTruthy();
    expect(screen.getByText('terraform')).toBeTruthy(); // still_missing
    expect(cover.generateCoverLetter).toHaveBeenCalledWith(
      'run-1',
      expect.any(Function),
    );
  });

  it('guides the user to tailor a resume first when none exist', async () => {
    renderCover(stubCover(), stubResumes([]));
    expect(await screen.findByText(/tailor a resume first/i)).toBeTruthy();
  });

  it('lists previously generated cover letters', async () => {
    const summaries: CoverLetterSummary[] = [
      {
        id: 'cl-9',
        run_id: 'run-1',
        created_at: '2026-07-19T10:00:00.000Z',
        target_role: 'Platform Engineer',
      },
    ];
    renderCover(
      stubCover({ listCoverLetters: async () => summaries }),
      stubResumes(),
    );
    expect(await screen.findByText('Platform Engineer')).toBeTruthy();
  });
});
