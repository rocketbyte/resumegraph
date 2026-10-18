import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LoadingState } from './LoadingState';

describe('LoadingState', () => {
  it('announces what is loading without drawing the word', () => {
    /*
     * The spinner already says "loading"; printing it puts a line on screen
     * that is gone a moment later and replaced by a differently-shaped page.
     * A screen reader still gets it, from the spinner's labelled status.
     */
    const { container } = render(<LoadingState label="Loading your resumes" />);
    expect(
      screen.getByRole('status', { name: 'Loading your resumes' }),
    ).toBeTruthy();
    expect(container.querySelector('.ui-loading')).toBeTruthy();
    // Nothing visible reads "Loading…" as page copy.
    expect(container.textContent).not.toMatch(/Loading…/);
  });
});

/**
 * A dialog is drawn over the PAGE, wherever it was declared.
 *
 * The scrim is `position: fixed; inset: 0`, which covers the viewport only
 * while no ancestor has made itself a containing block — and a `transform`
 * does. `.ui-card--interactive:hover` lifts a card by two pixels, so a dialog
 * opened from a control inside one was laid out against THE CARD: a scrim the
 * size of a library tile with the panel centred in it.
 *
 * jsdom applies no stylesheet and lays nothing out, so the assertion is the
 * property that makes the failure impossible rather than the appearance: the
 * dialog is mounted in the body, not inside the element that opened it.
 */
