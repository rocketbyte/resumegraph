import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Dropzone } from './Dropzone';
import { LoadingState } from './LoadingState';
import { Field, Input } from './Field';
import { Tabs } from './Tabs';
import { ChatBubble } from './ChatBubble';
import { Stepper } from './Stepper';
import { ScoreRing } from './ScoreRing';
import { SegmentedControl, type SegmentOption } from './SegmentedControl';

describe('Button', () => {
  it('shows a spinner and disables while loading', () => {
    render(
      <Button loading onClick={vi.fn()}>
        Save
      </Button>,
    );
    const btn = screen.getByRole('button', {
      name: /save/i,
    }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(screen.getByRole('status')).toBeTruthy();
  });
});

describe('Field', () => {
  it('wires aria-invalid and aria-describedby to the control when in error', () => {
    render(
      <Field label="Email" error="Required">
        {({ id, describedBy, invalid }) => (
          <Input id={id} aria-describedby={describedBy} invalid={invalid} />
        )}
      </Field>,
    );
    const input = screen.getByLabelText('Email');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const describedBy = input.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(screen.getByText('Required').id).toBe(describedBy);
  });
});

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

describe('Tabs', () => {
  it('moves selection with arrow keys', () => {
    function Harness() {
      const [v, setV] = useState('a');
      return (
        <Tabs
          aria-label="Modes"
          value={v}
          onChange={setV}
          tabs={[
            { id: 'a', label: 'A' },
            { id: 'b', label: 'B' },
          ]}
        />
      );
    }
    render(<Harness />);
    const first = screen.getByRole('tab', { name: 'A' });
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(
      screen.getByRole('tab', { name: 'B' }).getAttribute('aria-selected'),
    ).toBe('true');
  });
});

describe('Dialog', () => {
  it('renders when open, traps initial focus, and closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="Confirm" onClose={onClose}>
        <button type="button">Inside</button>
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Inside' }),
    );
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders nothing when closed', () => {
    const { container } = render(
      <Dialog open={false} title="Confirm" onClose={vi.fn()}>
        <span>hidden</span>
      </Dialog>,
    );
    expect(container.firstChild).toBeNull();
  });
});

describe('ChatBubble', () => {
  it('exposes the author as text, not by alignment or color alone', () => {
    render(
      <ChatBubble author="candidate" label="Your answer">
        three years of Terraform
      </ChatBubble>,
    );
    // The label is visually hidden for the candidate but must still be readable.
    expect(screen.getByText('Your answer')).toBeTruthy();
    expect(screen.getByText('three years of Terraform')).toBeTruthy();
  });

  it('shows the coach label and its meta line visibly', () => {
    render(
      <ChatBubble author="coach" label="Question 2 of 5" meta="Terraform">
        What have you shipped?
      </ChatBubble>,
    );
    expect(screen.getByText('Question 2 of 5')).toBeTruthy();
    expect(screen.getByText('Terraform')).toBeTruthy();
  });
});

describe('Stepper', () => {
  const steps = [
    { label: 'Upload', icon: 'upload' },
    { label: 'Interview', icon: 'forum' },
    { label: 'Review', icon: 'fact_check' },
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

describe('SegmentedControl', () => {
  type Filter = 'all' | 'ready';
  const options: readonly SegmentOption<Filter>[] = [
    { value: 'all', label: 'All' },
    { value: 'ready', label: 'Ready' },
  ];

  function Harness() {
    const [value, setValue] = useState<Filter>('all');
    return (
      // Explicit type argument: inference widens `value` to `string` here,
      // which then rejects the union-typed setter.
      <SegmentedControl<Filter>
        options={options}
        value={value}
        onChange={setValue}
        aria-label="Filter"
      />
    );
  }

  it('is a single-choice group operable with the arrow keys', () => {
    render(<Harness />);
    const all = screen.getByRole('radio', { name: 'All' });
    expect(all.getAttribute('aria-checked')).toBe('true');

    fireEvent.keyDown(all, { key: 'ArrowRight' });
    expect(
      screen.getByRole('radio', { name: 'Ready' }).getAttribute('aria-checked'),
    ).toBe('true');

    // Wraps back around rather than dead-ending.
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Ready' }), {
      key: 'ArrowRight',
    });
    expect(
      screen.getByRole('radio', { name: 'All' }).getAttribute('aria-checked'),
    ).toBe('true');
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
describe('a dialog escapes whatever opened it', () => {
  it('mounts in the body, not in its declaring container', () => {
    const { container } = render(
      <div className="ui-card ui-card--interactive">
        <Dialog open onClose={() => undefined} title="Delete it?">
          <p>Gone for good.</p>
        </Dialog>
      </div>,
    );

    expect(document.body.querySelector('.ui-dialog__scrim')).toBeTruthy();
    expect(
      container.querySelector('.ui-dialog__scrim'),
      'inside a transformed ancestor the scrim is the size of that ancestor',
    ).toBeNull();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  /*
   * A dialog the candidate WRITES in can ask for room; a question cannot take
   * it by default. The narrow panel is right for a confirmation and wrong for a
   * box someone pastes a job posting into — at 27rem the posting arrives as a
   * column a few words across.
   */
  it('stays narrow unless a caller asks for room', () => {
    const { unmount } = render(
      <Dialog open onClose={() => undefined} title="Delete it?">
        <p>Gone for good.</p>
      </Dialog>,
    );
    expect(document.body.querySelector('.ui-dialog')?.className).not.toContain(
      'ui-dialog--wide',
    );
    unmount();

    render(
      <Dialog
        open
        onClose={() => undefined}
        title="Tailor to a job"
        size="wide"
      >
        <p>Paste the posting.</p>
      </Dialog>,
    );
    expect(document.body.querySelector('.ui-dialog--wide')).toBeTruthy();
  });

  it('renders nothing at all while it is shut', () => {
    render(
      <Dialog open={false} onClose={() => undefined} title="Delete it?">
        <p>Gone for good.</p>
      </Dialog>,
    );
    expect(document.body.querySelector('.ui-dialog__scrim')).toBeNull();
  });
});
