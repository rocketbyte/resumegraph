import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ResumeLanguages } from '@resumegraph/core';
import { TranslateMenu } from './TranslateMenu';

const languages: ResumeLanguages = {
  current: 'es',
  versions: [
    { language: 'es', state: 'current' },
    { language: 'en', state: 'saved' },
    { language: 'fr', state: 'outdated' },
  ],
};

function open(props: Partial<Parameters<typeof TranslateMenu>[0]> = {}) {
  const onSelect = vi.fn();
  render(
    <TranslateMenu
      languages={languages}
      switching={null}
      failure={null}
      onSelect={onSelect}
      {...props}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: /español/i }));
  return { onSelect, menu: screen.getByRole('menu') };
}

describe('TranslateMenu', () => {
  it('switches on choosing a language, and not to the current one', () => {
    const { onSelect, menu } = open();
    const current = within(menu)
      .getAllByRole('menuitemradio')
      .find((i) => i.getAttribute('lang') === 'es') as HTMLElement;
    expect(current.getAttribute('aria-disabled')).toBe('true');

    fireEvent.click(
      within(menu)
        .getAllByRole('menuitemradio')
        .find((i) => i.getAttribute('lang') === 'de') as HTMLElement,
    );
    expect(onSelect).toHaveBeenCalledWith('de');
  });

  it('says how many translations are left, and why one was refused', () => {
    const { menu } = open({ remaining: 3, failure: 'quota' });
    expect(within(menu).getByText(/3 left this month/)).toBeTruthy();
    expect(
      within(menu).getByText(/used all the translations your plan includes/i),
    ).toBeTruthy();
  });

  it('counts nothing on a plan without a limit, and says when to try again', () => {
    const { menu } = open({
      remaining: null,
      failure: 'limited',
      retryAfterS: 3 * 3600 - 5,
    });
    expect(
      within(menu).getByText(
        /busy today.*translate your resumes again in 3 hours/i,
      ),
    ).toBeTruthy();
    expect(menu.textContent).not.toMatch(/left|plan|uses one/i);
  });
});
