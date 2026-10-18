import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IconChecklist, IconMessages, IconUpload } from '@tabler/icons-react';
import { Stepper } from './Stepper';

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
