import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Dropzone } from './Dropzone';
import { Field, Input } from './Field';
import { Tabs } from './Tabs';

describe('Button', () => {
  it('shows a spinner and disables while loading', () => {
    render(
      <Button loading onClick={vi.fn()}>
        Save
      </Button>,
    );
    const btn = screen.getByRole('button', { name: /save/i }) as HTMLButtonElement;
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
