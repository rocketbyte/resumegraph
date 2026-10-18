import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ResumeLanguages } from '@cvgs/core';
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
  it('names the current language on its trigger', () => {
    render(
      <TranslateMenu
        languages={languages}
        switching={null}
        failure={null}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: /español/i })).toBeTruthy();
  });

  it('lists the languages already on the resume first, with what each costs', () => {
    const { menu } = open();
    const items = within(menu).getAllByRole('menuitemradio');
    expect(items.slice(0, 3).map((i) => i.getAttribute('lang'))).toEqual([
      'en',
      'es',
      'fr',
    ]);
    expect(items[0]?.textContent).toMatch(/saved/i);
    expect(items[1]?.textContent).toMatch(/current/i);
    expect(items[2]?.textContent).toMatch(/outdated/i);
    expect(items).toHaveLength(18);
  });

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

  it("counts Free's translations without promising a new month", () => {
    const { menu } = open({ remaining: 2, once: true });
    expect(within(menu).getByText(/2 free left/)).toBeTruthy();
  });
});
