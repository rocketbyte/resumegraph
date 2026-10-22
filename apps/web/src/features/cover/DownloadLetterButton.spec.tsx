import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CoverLetterView } from '@resumegraph/core';
import { ExportError } from '../../api.js';
import { DownloadLetterButton } from './DownloadLetterButton.js';

const letter: CoverLetterView = {
  id: 'cl-1',
  created_at: '2026-09-19T00:00:00.000Z',
  target_role: 'Senior Engineer',
  letter: {
    greeting: 'Dear Hiring Team,',
    paragraphs: ['I build platforms.'],
    closing: 'Sincerely,',
    signature: 'Ada Lovelace',
    still_missing: [],
  },
};

describe('downloading a cover letter', () => {
  /* A refusal is an answer, and saying "try again" would invite the candidate
     to keep pressing a button their plan does not include. */
  it('says a plan does not include it, rather than that it failed', async () => {
    render(
      <DownloadLetterButton
        letter={letter}
        client={{
          exportCoverLetterPdf: async () => {
            throw new ExportError('no', 'not_entitled');
          },
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /download pdf/i }));

    expect((await screen.findByRole('alert')).textContent).toMatch(
      /aren’t included in your plan/i,
    );
  });
});
