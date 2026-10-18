import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ImportError, type BlankRunClient } from '../api.js';
import { NewDocumentCard } from './NewDocumentCard.js';

function Address() {
  return <output data-testid="where">{useLocation().pathname}</output>;
}

/**
 * Mounted through the CARD, not the dialog alone — the claim under test is that
 * one tile asks the question, so the press that opens it is part of the flow.
 */
function mount(over: Partial<BlankRunClient> = {}) {
  const client: BlankRunClient = {
    createBlankRun: async () => ({ run_id: 'blank-1' }),
    importResume: async () => ({ run_id: 'import-1' }),
    ...over,
  };
  return render(
    <MemoryRouter initialEntries={['/resumes']}>
      <Routes>
        <Route
          path="/resumes"
          element={
            <>
              <NewDocumentCard client={client} />
              <Address />
            </>
          }
        />
        <Route path="/resumes/:id/editor" element={<Address />} />
      </Routes>
    </MemoryRouter>,
  );
}

const tile = () => screen.getByRole('button', { name: 'Start a new resume' });
const openDialog = () => fireEvent.click(tile());
const zone = () =>
  screen.getByRole('button', { name: 'Upload a resume to start from' });
const blankChoice = () => screen.getByRole('button', { name: /blank resume/i });

const pdf = (name = 'resume.pdf') =>
  new File(['%PDF-1.4 ...'], name, { type: 'application/pdf' });

/* A drop as a browser delivers it: `types` says files are being dragged. */
const drop = (file: File) =>
  fireEvent.drop(zone(), {
    dataTransfer: {
      files: [file],
      types: ['Files'],
      items: [{ kind: 'file', type: file.type, getAsFile: () => file }],
    },
  });

describe('one tile, asked once', () => {
  it('names the tile for the question, not for one of the answers', () => {
    /*
     * A control promising "blank" that then asks whether blank was meant is a
     * press carrying no information. Naming it for the choice is what makes
     * asking one honest.
     */
    mount();
    expect(tile()).toBeTruthy();
    expect(screen.getByText('New resume')).toBeTruthy();
    expect(
      screen.getByText(/start from scratch, or from one you already have/i),
    ).toBeTruthy();
  });

  it('does not create anything until the question is answered', async () => {
    const createBlankRun = vi.fn(async () => ({ run_id: 'blank-1' }));
    mount({ createBlankRun });
    openDialog();
    await screen.findByRole('dialog');
    expect(createBlankRun).not.toHaveBeenCalled();
    expect(screen.getByTestId('where').textContent).toBe('/resumes');
  });

  it('offers both ways, with what each costs', async () => {
    // Blank is free and importing is a model call. Both say so here, before
    // either is chosen — not afterwards, and never only on the bill.
    mount();
    openDialog();
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toMatch(
      /start from scratch and write it yourself/i,
    );
    expect(dialog.textContent).toMatch(/free/i);
    expect(dialog.textContent).toMatch(/uses 1 import from your allowance/i);
  });

  it('takes the blank path into the editor', async () => {
    mount({ createBlankRun: async () => ({ run_id: 'blank-9' }) });
    openDialog();
    fireEvent.click(
      await screen.findByRole('button', { name: /blank resume/i }),
    );
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/resumes/blank-9/editor',
      ),
    );
  });

  it('takes the import path into the editor', async () => {
    mount({ importResume: async () => ({ run_id: 'imported-9' }) });
    openDialog();
    await screen.findByRole('dialog');
    drop(pdf());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/resumes/imported-9/editor',
      ),
    );
  });

  it('accepts the file on the choice itself, without a second press', async () => {
    /*
     * Choosing "from an existing resume" and choosing the file are the same
     * intention; splitting them across two presses buys nothing.
     */
    const importResume = vi.fn(async () => ({ run_id: 'r1' }));
    mount({ importResume });
    openDialog();
    await screen.findByRole('dialog');
    const file = pdf('ada.pdf');
    drop(file);
    await waitFor(() => expect(importResume).toHaveBeenCalledWith(file));
  });

  it('says which formats it takes', async () => {
    mount();
    openDialog();
    await screen.findByRole('dialog');
    expect(
      zone().querySelector('input[type="file"]')?.getAttribute('accept'),
    ).toContain('application/pdf');
  });

  it('reports a scanned document as unreadable, not as empty', async () => {
    /*
     * The failure that would otherwise look like a broken feature: a photo or a
     * scan carries no text, so it would produce an empty resume and leave the
     * candidate with no idea it was the file rather than the app.
     */
    mount({
      importResume: async () => {
        throw new ImportError('no text', 'unreadable');
      },
    });
    openDialog();
    await screen.findByRole('dialog');
    drop(pdf('scan.pdf'));
    expect(
      await screen.findByText(/couldn’t find any text in this file/i),
    ).toBeTruthy();
    expect(screen.getByTestId('where').textContent).toBe('/resumes');
  });

  it('names the accepted format when the file is the wrong kind', async () => {
    mount({
      importResume: async () => {
        throw new ImportError('nope', 'unsupported');
      },
    });
    openDialog();
    await screen.findByRole('dialog');
    drop(new File(['x'], 'cv.docx', { type: 'application/vnd.ms-word' }));
    expect(await screen.findByText(/upload a PDF/i)).toBeTruthy();
  });

  it('reports a spent allowance as an allowance, not a bad file', async () => {
    // Nothing is wrong with the file, and saying there is would send them
    // hunting for a better one.
    mount({
      importResume: async () => {
        throw new ImportError('spent', 'quota_exceeded');
      },
    });
    openDialog();
    await screen.findByRole('dialog');
    drop(pdf());
    expect(
      await screen.findByText(/used all the imports your plan allows/i),
    ).toBeTruthy();
  });

  it('stays open on failure so it can be tried again', async () => {
    let attempt = 0;
    mount({
      importResume: async () => {
        attempt += 1;
        if (attempt === 1) throw new ImportError('boom', 'failed');
        return { run_id: 'second-try' };
      },
    });
    openDialog();
    await screen.findByRole('dialog');
    drop(pdf());
    await screen.findByText(/couldn’t read that file/i);

    drop(pdf());
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/resumes/second-try/editor',
      ),
    );
  });

  it('says so when the blank path fails, and keeps the dialog open', async () => {
    mount({
      createBlankRun: async () => {
        throw new Error('nope');
      },
    });
    openDialog();
    fireEvent.click(
      await screen.findByRole('button', { name: /blank resume/i }),
    );
    expect(await screen.findByText(/couldn’t start it/i)).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('does not run both paths at once', async () => {
    // Pressing blank while a file is being read would mint a second document
    // the candidate never asked for.
    const createBlankRun = vi.fn(async () => ({ run_id: 'blank-1' }));
    mount({
      createBlankRun,
      importResume: () => new Promise(() => undefined),
    });
    openDialog();
    await screen.findByRole('dialog');
    drop(pdf());
    await screen.findByText('Reading your file…');

    expect(blankChoice()).toHaveProperty('disabled', true);
    fireEvent.click(blankChoice());
    expect(createBlankRun).not.toHaveBeenCalled();
  });

  it('closes on Escape without creating anything', async () => {
    const createBlankRun = vi.fn(async () => ({ run_id: 'blank-1' }));
    mount({ createBlankRun });
    openDialog();
    const dialog = await screen.findByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(createBlankRun).not.toHaveBeenCalled();
  });
});
