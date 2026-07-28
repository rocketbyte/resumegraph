import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppCrash } from './AppCrash.js';

describe('AppCrash', () => {
  it('tells the user what happened and offers a way back', () => {
    render(<AppCrash onRetry={() => undefined} />);

    // Announced assertively — the user is looking at a page that stopped working.
    expect(screen.getByRole('alert').textContent).toContain(
      'Something went wrong',
    );
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /reload/i })).toBeTruthy();
  });

  it('re-mounts the tree rather than only reloading', () => {
    const onRetry = vi.fn();
    render(<AppCrash onRetry={onRetry} />);

    screen.getByRole('button', { name: /try again/i }).click();

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('shows the user no error text', () => {
    // The stack trace is on its way to us; to them it is noise, and it can carry
    // fragments of whatever they were working on.
    const { container } = render(<AppCrash onRetry={() => undefined} />);
    expect(container.textContent).not.toMatch(/error:|stack|undefined is not/i);
  });
});
