import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ImportError, type BlankRunClient } from '../api.js';
import { ImportResumeCard } from './ImportResumeCard.js';

function Address() {
  return <output data-testid="where">{useLocation().pathname}</output>;
}

function mount(importResume: BlankRunClient['importResume']) {
  const client = {
    createBlankRun: async () => ({ run_id: 'blank-1' }),
    importResume,
  } satisfies BlankRunClient;
  return render(
    <MemoryRouter initialEntries={['/resumes']}>
      <Routes>
        <Route
          path="/resumes"
          element={
            <>
              <ImportResumeCard client={client} />
              <Address />
            </>
          }
        />
        <Route path="/resumes/:id/editor" element={<Address />} />
      </Routes>
    </MemoryRouter>,
  );
}

const zone = () =>
  screen.getByRole('button', { name: 'Upload a resume to start from' });

/** Drops a file on the tile, the way the candidate would. */
function drop(file: File) {
  fireEvent.drop(zone(), { dataTransfer: { files: [file] } });
}

const pdf = (name = 'resume.pdf') =>
  new File(['%PDF-1.4 ...'], name, { type: 'application/pdf' });

describe('starting a document from a résumé you already have', () => {
  it('says what it costs before a file is chosen', async () => {
    /*
     * The blank tile beside this one is free, and this one is not. That has to
     * be readable BEFORE the file is picked — not in a dialog afterwards, and
     * never only on the bill.
     */
    mount(async () => ({ run_id: 'r1' }));
    expect(screen.getByText(/uses 1 import from your allowance/i)).toBeTruthy();
  });

  it('says which formats it takes', async () => {
    // The rule `DownloadMenu` follows for `.docx` export: name the gap rather
    // than let it be discovered.
    mount(async () => ({ run_id: 'r1' }));
    const input = zone().querySelector('input[type="file"]');
    expect(input?.getAttribute('accept')).toContain('application/pdf');
  });

  it('opens the new document in the editor', async () => {
    // The editor IS the review: every extracted field is editable there, which
    // beats a read-only diff the candidate has to approve first.
    mount(async () => ({ run_id: 'imported-9' }));
    drop(pdf());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/resumes/imported-9/editor',
      ),
    );
  });

  it('hands the chosen file to the client unchanged', async () => {
    const importResume = vi.fn(async () => ({ run_id: 'r1' }));
    mount(importResume);
    const file = pdf('ada.pdf');
    drop(file);
    await waitFor(() => expect(importResume).toHaveBeenCalledWith(file));
  });

  it('reports a scanned document as unreadable, not as empty', async () => {
    /*
     * The failure that would otherwise look like the feature is broken: a photo
     * or a scan carries no text, so it would produce an empty résumé and leave
     * the candidate with no idea it was the file rather than the app.
     */
    mount(async () => {
      throw new ImportError('no text', 'unreadable');
    });
    drop(pdf('scan.pdf'));
    expect(
      await screen.findByText(/couldn’t read any text in that file/i),
    ).toBeTruthy();
    expect(screen.getByTestId('where').textContent).toBe('/resumes');
  });

  it('names the accepted format when the file is the wrong kind', async () => {
    mount(async () => {
      throw new ImportError('nope', 'unsupported');
    });
    drop(new File(['x'], 'resume.docx', { type: 'application/vnd.ms-word' }));
    expect(await screen.findByText(/please choose a PDF/i)).toBeTruthy();
  });

  it('reports a spent allowance as an allowance, not a bad file', async () => {
    // Nothing is wrong with the file, and telling them there is would send them
    // hunting for a better one.
    mount(async () => {
      throw new ImportError('spent', 'quota_exceeded');
    });
    drop(pdf());
    expect(
      await screen.findByText(/used all your imports this month/i),
    ).toBeTruthy();
  });

  it('creates nothing when the import fails', async () => {
    mount(async () => {
      throw new ImportError('boom', 'failed');
    });
    drop(pdf());
    await screen.findByText(/something went wrong reading that file/i);
    expect(screen.getByTestId('where').textContent).toBe('/resumes');
  });

  it('can be tried again after a failure', async () => {
    // A tile that failed once and stayed dead would leave the candidate with no
    // way forward but a reload.
    let attempt = 0;
    mount(async () => {
      attempt += 1;
      if (attempt === 1) throw new ImportError('boom', 'failed');
      return { run_id: 'second-try' };
    });
    drop(pdf());
    await screen.findByText(/something went wrong/i);

    drop(pdf());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/resumes/second-try/editor',
      ),
    );
  });

  it('shows progress while it reads', async () => {
    let release: (v: { run_id: string }) => void = () => undefined;
    mount(() => new Promise((r) => (release = r)));
    drop(pdf());
    expect(await screen.findByText('Reading it…')).toBeTruthy();
    release({ run_id: 'r1' });
  });
});
