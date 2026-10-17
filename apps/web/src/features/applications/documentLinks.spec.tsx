import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ApplicationRefusedError, type ApplicationClient } from '../../api';
import {
  ApplicationChip,
  DocumentLinksProvider,
  useTrackRun,
} from './documentLinks';

function client(over: Partial<ApplicationClient> = {}) {
  return {
    documentLinks: vi.fn(async () => [
      {
        kind: 'resume' as const,
        id: 'r1',
        application_id: 'a1',
        title: 'Analyst',
        company: 'Acme',
        stage: 'interviewing' as const,
      },
      {
        kind: 'resume' as const,
        id: 'r1',
        application_id: 'a2',
        title: 'Analyst',
        company: 'Globex',
        stage: 'applied' as const,
      },
    ]),
    trackRun: vi.fn(),
    ...over,
  } as unknown as ApplicationClient;
}

function Where() {
  const { pathname, search } = useLocation();
  return <output>{pathname + search}</output>;
}

function Track() {
  const track = useTrackRun();
  return (
    <button type="button" onClick={() => void track?.('r9')}>
      Track
    </button>
  );
}

function renderWith(c: ApplicationClient, children: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={['/resumes']}>
      <DocumentLinksProvider client={c}>
        <Routes>
          <Route path="*" element={children} />
        </Routes>
        <Where />
      </DocumentLinksProvider>
    </MemoryRouter>,
  );
}

describe('document links (#125)', () => {
  it('names the first application holding a document, and how many more', async () => {
    renderWith(client(), <ApplicationChip kind="resume" id="r1" />);
    const chip = await screen.findByRole('link', {
      name: 'Open the Acme application, Interviewing',
    });
    expect(chip.getAttribute('href')).toBe('/applications/a1');
    expect(chip.textContent).toContain('+1');
  });

  it('shows nothing for a document no application holds', async () => {
    const c = client();
    renderWith(c, <ApplicationChip kind="cover_letter" id="r1" />);
    await waitFor(() => expect(c.documentLinks).toHaveBeenCalled());
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('opens the application it tracked', async () => {
    const c = client({ trackRun: vi.fn(async () => ({ id: 'a7' }) as never) });
    renderWith(c, <Track />);
    fireEvent.click(screen.getByRole('button', { name: 'Track' }));
    expect(await screen.findByText('/applications/a7')).toBeTruthy();
  });

  it('asks for a company when the posting named none', async () => {
    const c = client({
      trackRun: vi.fn(async () => {
        throw new ApplicationRefusedError('no_company');
      }),
    });
    renderWith(c, <Track />);
    fireEvent.click(screen.getByRole('button', { name: 'Track' }));
    expect(await screen.findByText('/applications?import=r9')).toBeTruthy();
  });
});
