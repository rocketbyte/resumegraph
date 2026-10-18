import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('disables itself and reports busy while loading', () => {
    render(
      <Button loading onClick={vi.fn()}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: /save/i });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });
});
