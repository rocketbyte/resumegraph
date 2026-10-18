import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScoreRing } from './ScoreRing';

describe('ScoreRing', () => {
  it('reports the value as text for assistive tech and clamps out-of-range input', () => {
    const { rerender } = render(
      <ScoreRing value={62} label="Job match score" />,
    );
    expect(
      screen.getByRole('img', { name: 'Job match score: 62%' }),
    ).toBeTruthy();

    rerender(<ScoreRing value={140} label="Job match score" />);
    expect(
      screen.getByRole('img', { name: 'Job match score: 100%' }),
    ).toBeTruthy();
  });
});
