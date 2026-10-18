import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ResumeLanguages, RunView } from '@resumegraph/core';
import { SavedResume } from './SavedResume';
import type { AccountClient, ResumeClient, TranslationClient } from '../api.js';

const resume = (summary: string): RunView =>
  ({
    run_id: 'r1',
    status: 'done',
    origin: 'scratch',
    result: {
      resume_object: {
        name: 'Ada Lovelace',
        contact: {},
        links: [],
        summary,
        skills: [],
        experience: [],
        education: [],
        certifications: [],
      },
      changes: [],
      answer_placements: [],
      still_missing: [],
    },
  }) as unknown as RunView;

function mount(translation: TranslationClient) {
  const views = [resume('Keeps systems up.'), resume('Mantiene los sistemas.')];
  const getRun = vi.fn(async () => views.shift() ?? resume('?'));
  const client = { getRun } as unknown as ResumeClient;
  const account = {
    getUsage: async () => ({ plan: 'free', translations_remaining: 4 }),
  } as unknown as AccountClient;
  render(
    <MemoryRouter initialEntries={['/resumes/r1']}>
      <Routes>
        <Route
          path="/resumes/:id"
          element={
            <SavedResume
              client={client}
              accountClient={account}
              translationClient={translation}
            />
          }
        />
      </Routes>
    </MemoryRouter>,
  );
  return { getRun };
}

describe('translating from the preview', () => {
  it('switches, then shows the resume in the new language', async () => {
    const after: ResumeLanguages = {
      current: 'es',
      versions: [
        { language: 'es', state: 'current' },
        { language: 'en', state: 'saved' },
      ],
    };
    const translation: TranslationClient = {
      getLanguages: async () => ({ current: null, versions: [] }),
      switchLanguage: vi.fn(async () => after),
    };
    const { getRun } = mount(translation);
    await waitFor(() => screen.getByText('Keeps systems up.'));

    fireEvent.click(screen.getByRole('button', { name: /translate/i }));
    expect(screen.getByText(/4 free left/)).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole('menu'))
        .getAllByRole('menuitemradio')
        .find((i) => i.getAttribute('lang') === 'es') as HTMLElement,
    );

    await waitFor(() => screen.getByText('Mantiene los sistemas.'));
    expect(translation.switchLanguage).toHaveBeenCalledWith('r1', 'es');
    expect(getRun).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: /español/i })).toBeTruthy();
  });
});
