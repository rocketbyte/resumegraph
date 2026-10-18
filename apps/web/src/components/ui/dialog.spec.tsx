import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Dialog, DialogContent, DialogTitle } from './dialog';

/*
 * A dialog the candidate WRITES in can ask for room; a question cannot take it
 * by default. At the narrow width a pasted job posting arrives as a column a
 * few words across.
 */
describe('DialogContent size', () => {
  it('stays narrow unless a caller asks for room', () => {
    const { unmount } = render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Delete it?</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole('dialog').className).toContain('sm:max-w-md');
    unmount();

    render(
      <Dialog open>
        <DialogContent size="wide">
          <DialogTitle>Tailor to a job</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole('dialog').className).toContain('sm:max-w-2xl');
  });
});
