import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { MergeProposal } from '@cvgs/core';
import { MergeReview } from './MergeReview';

const proposal = (over: Partial<MergeProposal> = {}): MergeProposal => ({
  merge_id: 'm1',
  source_label: 'Senior SRE',
  expires_at: '2026-09-27T00:00:00Z',
  summary: {
    new_entries: 0,
    matched_entries: 1,
    duplicate_bullets: 0,
    new_bullets: 0,
    new_details: 3,
    conflicts: 0,
  },
  conflicts: [],
  ...over,
});

describe('MergeReview', () => {
  it('says what a resume adds beyond roles and lines', () => {
    render(
      <MergeReview
        proposal={proposal()}
        onApply={vi.fn()}
        onDiscard={vi.fn()}
      />,
    );
    expect(screen.getByText(/new details/i).textContent).toMatch(/3/);
  });

  it('asks which email is current, and applies the choice', () => {
    const onApply = vi.fn();
    render(
      <MergeReview
        proposal={proposal({
          conflicts: [
            {
              existing: 'profile',
              incoming: 'profile',
              field: 'email',
              existing_value: 'ada@old.dev',
              incoming_value: 'ada@new.dev',
            },
          ],
        })}
        onApply={onApply}
        onDiscard={vi.fn()}
      />,
    );

    expect(screen.getByText('Email')).toBeTruthy();
    fireEvent.click(screen.getByText('ada@new.dev'));
    fireEvent.click(
      screen.getByRole('button', { name: /add to my career profile/i }),
    );

    expect(onApply).toHaveBeenCalledWith([
      { existing: 'profile', field: 'email', keep: 'incoming' },
    ]);
  });
});
