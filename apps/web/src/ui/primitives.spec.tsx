import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dropzone } from './Dropzone';
import { LoadingState } from './LoadingState';
import { Stepper } from './Stepper';
import { ScoreRing } from './ScoreRing';
import { IconChecklist, IconMessages, IconUpload } from '@tabler/icons-react';

describe('Dropzone', () => {
  it('is keyboard-activatable and reports the chosen file', () => {
    const onFile = vi.fn();
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click');
    render(<Dropzone label="Upload resume" onFile={onFile} />);

    const zone = screen.getByRole('button', { name: 'Upload resume' });
    fireEvent.keyDown(zone, { key: 'Enter' });
    expect(clickSpy).toHaveBeenCalled();

    const input = zone.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['cv'], 'cv.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onFile).toHaveBeenCalledWith(file);
    clickSpy.mockRestore();
  });
});

describe('Stepper', () => {
  const steps = [
    { label: 'Upload', icon: IconUpload },
    { label: 'Interview', icon: IconMessages },
    { label: 'Review', icon: IconChecklist },
  ] as const;

  it('marks exactly one step current and states each state in text', () => {
    render(<Stepper steps={steps} current={1} />);
    const current = document.querySelectorAll('li[aria-current="step"]');
    expect(current).toHaveLength(1);
    // State reaches assistive tech as words, not only as color.
    expect(screen.getByText('(completed)')).toBeTruthy();
    expect(screen.getByText('(current step)')).toBeTruthy();
    expect(screen.getByText('(not started)')).toBeTruthy();
  });
});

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

describe('LoadingState', () => {
  it('announces what is loading without drawing the word', () => {
    /*
     * The spinner already says "loading"; printing it puts a line on screen
     * that is gone a moment later and replaced by a differently-shaped page.
     * A screen reader still gets it, from Spinner's visually-hidden status.
     */
    const { container } = render(<LoadingState label="Loading your resumes" />);
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText('Loading your resumes')).toBeTruthy();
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
