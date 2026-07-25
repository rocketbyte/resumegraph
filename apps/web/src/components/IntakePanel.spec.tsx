import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ResumeIntakeRequest, SourceResume } from '@cvgs/core';
import { IntakePanel } from './IntakePanel';

const sources: SourceResume[] = [
  {
    id: 's1',
    filename: 'Senior Product Designer.pdf',
    content_type: 'application/pdf',
    created_at: '2026-07-24T10:00:00.000Z',
  },
  {
    id: 's2',
    filename: 'General Portfolio 2024.pdf',
    content_type: 'application/pdf',
    created_at: '2026-07-20T10:00:00.000Z',
  },
  {
    id: 's3',
    filename: 'UX Researcher V2.pdf',
    content_type: 'application/pdf',
    created_at: '2026-07-18T10:00:00.000Z',
  },
];

function renderPanel(
  opts: {
    list?: (limit: number) => Promise<SourceResume[]>;
    onContinue?: (resume: ResumeIntakeRequest, jobText: string) => void;
  } = {},
) {
  const onContinue = opts.onContinue ?? vi.fn();
  render(
    <IntakePanel
      listSources={opts.list ?? (async () => sources)}
      onContinue={onContinue}
    />,
  );
  return { onContinue };
}

const fileInput = () =>
  document.querySelector('input[type="file"]') as HTMLInputElement;

function uploadFile(name = 'cv.txt') {
  fireEvent.change(fileInput(), {
    target: { files: [new File(['resume'], name, { type: 'text/plain' })] },
  });
}

function fillJob() {
  fireEvent.change(screen.getByLabelText('Job description'), {
    target: { value: 'senior SRE' },
  });
}

const continueButton = () =>
  screen.getByRole('button', {
    name: /continue to interview/i,
  }) as HTMLButtonElement;

describe('IntakePanel', () => {
  it('offers no paste field for the resume', async () => {
    renderPanel();
    await screen.findByRole('radio', { name: /Senior Product Designer/ });
    expect(screen.queryByLabelText('Paste resume')).toBeNull();
  });

  it('lists at most three previous resumes, newest first', async () => {
    const fourth: SourceResume = {
      id: 's4',
      filename: 'Oldest.pdf',
      content_type: 'application/pdf',
      created_at: '2026-01-01T00:00:00.000Z',
    };
    renderPanel({ list: async () => [...sources, fourth] });

    await screen.findByRole('radio', { name: /Senior Product Designer/ });
    const names = screen
      .getAllByRole('radio')
      .map((r) => r.parentElement?.textContent);
    expect(names).toEqual([
      'Senior Product Designer.pdf',
      'General Portfolio 2024.pdf',
      'UX Researcher V2.pdf',
    ]);
  });

  it('starts a run from a selected resume without re-uploading it', async () => {
    const { onContinue } = renderPanel();
    const chip = await screen.findByRole('radio', {
      name: /Senior Product Designer/,
    });

    fireEvent.click(chip);
    fillJob();
    expect(continueButton().disabled).toBe(false);

    fireEvent.click(continueButton());
    await waitFor(() =>
      expect(onContinue).toHaveBeenCalledWith(
        { resume_id: 's1' },
        'senior SRE',
      ),
    );
  });

  it('keeps a file and a selection mutually exclusive', async () => {
    renderPanel();
    const chip = await screen.findByRole('radio', {
      name: /Senior Product Designer/,
    });

    uploadFile();
    expect(screen.getByText('cv.txt')).toBeTruthy();

    // Selecting a previous resume drops the file …
    fireEvent.click(chip);
    expect((chip as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByText('cv.txt')).toBeNull();

    // … and choosing a file again drops the selection.
    uploadFile('other.txt');
    expect((chip as HTMLInputElement).checked).toBe(false);
    expect(screen.getByText('other.txt')).toBeTruthy();
  });

  it('gates Continue until a resume and a job are both provided', async () => {
    renderPanel();
    await screen.findByRole('radio', { name: /Senior Product Designer/ });

    expect(continueButton().disabled).toBe(true);
    fillJob();
    expect(continueButton().disabled).toBe(true);

    fireEvent.click(screen.getByRole('radio', { name: /UX Researcher/ }));
    expect(continueButton().disabled).toBe(false);
  });

  it('omits the list when there is nothing to offer, and still uploads', async () => {
    const { onContinue } = renderPanel({ list: async () => [] });
    await waitFor(() => expect(screen.queryAllByRole('radio')).toHaveLength(0));
    expect(screen.queryByText(/or select existing/i)).toBeNull();

    uploadFile();
    fillJob();
    fireEvent.click(continueButton());
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
  });

  it('stays usable when the list fails to load', async () => {
    const { onContinue } = renderPanel({
      list: async () => {
        throw new Error('offline');
      },
    });
    await waitFor(() => expect(screen.queryAllByRole('radio')).toHaveLength(0));

    uploadFile();
    fillJob();
    fireEvent.click(continueButton());
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
  });
});
