import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type {
  ResumeIntakeRequest,
  RunSummary,
  RunView,
  TailoredResume,
} from '@cvgs/core';
import { IntakePanel } from './IntakePanel';
import type { ResumeClient } from '../api';

const runs: RunSummary[] = [
  {
    run_id: 'run-1',
    created_at: '2026-07-24T10:00:00.000Z',
    target_role: 'Senior Product Designer',
    status: 'done',
  },
  {
    run_id: 'run-2',
    created_at: '2026-07-20T10:00:00.000Z',
    target_role: 'Staff SRE',
    status: 'done',
  },
  {
    run_id: 'run-3',
    created_at: '2026-07-18T10:00:00.000Z',
    target_role: 'Platform Engineer',
    status: 'done',
  },
];

const tailored = {
  resume_object: {
    name: 'Ada Lovelace',
    headline: 'Staff Engineer',
    contact: { email: 'ada@example.com' },
    summary: 'Ten years of platform work.',
    skills: [],
    experience: [],
    education: [],
  },
  changes: [],
  answer_placements: [],
  still_missing: [],
} as unknown as TailoredResume;

type PanelClient = Pick<ResumeClient, 'listRuns' | 'getRun'>;

function stubClient(overrides: Partial<PanelClient> = {}): PanelClient {
  return {
    listRuns: async () => runs,
    getRun: async () =>
      ({ run_id: 'run-1', status: 'done', result: tailored }) as RunView,
    ...overrides,
  };
}

function renderPanel(opts: { client?: PanelClient } = {}) {
  const onContinue =
    vi.fn<(resume: ResumeIntakeRequest, jobText: string) => void>();
  render(
    <IntakePanel
      client={opts.client ?? stubClient()}
      onContinue={onContinue}
    />,
  );
  return { onContinue };
}

function uploadFile(name = 'cv.txt') {
  const input = document.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;
  fireEvent.change(input, {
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

  it('offers at most three finished resumes, newest first', async () => {
    const older: RunSummary = {
      run_id: 'run-4',
      created_at: '2026-01-01T00:00:00.000Z',
      target_role: 'Backend Engineer',
      status: 'done',
    };
    renderPanel({
      client: stubClient({ listRuns: async () => [...runs, older] }),
    });

    await screen.findByRole('radio', { name: /Senior Product Designer/ });
    const names = screen
      .getAllByRole('radio')
      .map((r) => r.parentElement?.textContent);
    expect(names).toEqual([
      'Senior Product Designer',
      'Staff SRE',
      'Platform Engineer',
    ]);
  });

  it('leaves out resumes that are not finished', async () => {
    renderPanel({
      client: stubClient({
        listRuns: async () => [
          { ...runs[0], status: 'awaiting_answers' } as RunSummary,
          runs[1],
        ],
      }),
    });
    await screen.findByRole('radio', { name: /Staff SRE/ });
    expect(screen.getAllByRole('radio')).toHaveLength(1);
  });

  it('starts a run from the text of a selected tailored resume', async () => {
    const { onContinue } = renderPanel();
    const chip = await screen.findByRole('radio', {
      name: /Senior Product Designer/,
    });

    fireEvent.click(chip);
    fillJob();
    expect(continueButton().disabled).toBe(false);
    fireEvent.click(continueButton());

    await waitFor(() => expect(onContinue).toHaveBeenCalled());
    const [resume, job] = onContinue.mock.calls[0];
    expect(job).toBe('senior SRE');
    // The saved resume travels as text — no re-upload, no storage lookup.
    expect('resume_text' in resume && resume.resume_text).toContain(
      'Ada Lovelace',
    );
  });

  it('keeps a file and a selection mutually exclusive', async () => {
    renderPanel();
    const chip = await screen.findByRole('radio', {
      name: /Senior Product Designer/,
    });

    uploadFile();
    expect(screen.getByText('cv.txt')).toBeTruthy();

    // Selecting a saved resume drops the file …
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

    fireEvent.click(screen.getByRole('radio', { name: /Platform Engineer/ }));
    expect(continueButton().disabled).toBe(false);
  });

  it('omits the list when there is nothing to offer, and still uploads', async () => {
    const { onContinue } = renderPanel({
      client: stubClient({ listRuns: async () => [] }),
    });
    await waitFor(() => expect(screen.queryAllByRole('radio')).toHaveLength(0));
    expect(screen.queryByText(/or select existing/i)).toBeNull();

    uploadFile();
    fillJob();
    fireEvent.click(continueButton());
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
  });

  it('stays usable when the list fails to load', async () => {
    const { onContinue } = renderPanel({
      client: stubClient({
        listRuns: async () => {
          throw new Error('offline');
        },
      }),
    });
    await waitFor(() => expect(screen.queryAllByRole('radio')).toHaveLength(0));

    uploadFile();
    fillJob();
    fireEvent.click(continueButton());
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
  });

  it('reports a resume it cannot open instead of starting an empty run', async () => {
    const { onContinue } = renderPanel({
      client: stubClient({
        getRun: async () => ({ run_id: 'run-1', status: 'done' }) as RunView,
      }),
    });
    fireEvent.click(
      await screen.findByRole('radio', { name: /Senior Product Designer/ }),
    );
    fillJob();
    fireEvent.click(continueButton());

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(onContinue).not.toHaveBeenCalled();
  });
});

/*
 * Creating a resume here, for someone with no file at all. Every other route in
 * assumed a document the candidate already had, so a first-time user without a
 * CV on disk could not start the product.
 */
describe('IntakePanel — create a resume', () => {
  /** Fill the builder with one role and hand it back. */
  function fillOneRole() {
    fireEvent.change(screen.getByLabelText('Your name'), {
      target: { value: 'Grace Hopper' },
    });
    fireEvent.change(screen.getByLabelText('Company'), {
      target: { value: 'US Navy' },
    });
    fireEvent.change(screen.getByLabelText('Job title'), {
      target: { value: 'Rear Admiral' },
    });
    fireEvent.change(screen.getByLabelText('Started'), {
      target: { value: '1944-07' },
    });
    fireEvent.change(screen.getByLabelText('What you did'), {
      target: { value: 'Wrote the first compiler\nInvented COBOL' },
    });
  }

  it('offers creating one beside uploading', async () => {
    renderPanel();
    expect(
      await screen.findByRole('button', { name: /create a new one/i }),
    ).toBeTruthy();
    expect(screen.getByText('or')).toBeTruthy();
  });

  it('will not save a resume with no name or no role', async () => {
    renderPanel();
    fireEvent.click(
      await screen.findByRole('button', { name: /create a new one/i }),
    );
    const save = screen.getByRole('button', { name: /use this resume/i });
    expect(save.hasAttribute('disabled')).toBe(true);

    // A name alone is not a career.
    fireEvent.change(screen.getByLabelText('Your name'), {
      target: { value: 'Grace Hopper' },
    });
    expect(save.hasAttribute('disabled')).toBe(true);
  });

  it('sends what was typed, serialized like every other path', async () => {
    const { onContinue } = renderPanel();
    fireEvent.click(
      await screen.findByRole('button', { name: /create a new one/i }),
    );
    fillOneRole();
    fireEvent.click(screen.getByRole('button', { name: /use this resume/i }));

    fireEvent.change(screen.getByLabelText('Job description'), {
      target: { value: 'senior SRE' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );

    await waitFor(() => expect(onContinue).toHaveBeenCalledTimes(1));
    const [resume] = onContinue.mock.calls[0];
    expect('resume_text' in resume).toBe(true);
    const text = (resume as { resume_text: string }).resume_text;
    expect(text).toContain('Grace Hopper');
    expect(text).toContain('US Navy');
    expect(text).toContain('Wrote the first compiler');
    // One bullet per line, not one blob.
    expect(text).toContain('Invented COBOL');
  });

  it('treats a current role as ongoing rather than undated', async () => {
    const { onContinue } = renderPanel();
    fireEvent.click(
      await screen.findByRole('button', { name: /create a new one/i }),
    );
    fillOneRole();
    fireEvent.click(screen.getByLabelText(/i still work here/i));
    fireEvent.click(screen.getByRole('button', { name: /use this resume/i }));

    fireEvent.change(screen.getByLabelText('Job description'), {
      target: { value: 'senior SRE' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );

    await waitFor(() => expect(onContinue).toHaveBeenCalled());
    const [resume] = onContinue.mock.calls[0];
    expect((resume as { resume_text: string }).resume_text).toContain(
      'Present',
    );
  });

  it('summarises what was created, and lets it be edited again', async () => {
    renderPanel();
    fireEvent.click(
      await screen.findByRole('button', { name: /create a new one/i }),
    );
    fillOneRole();
    fireEvent.click(screen.getByRole('button', { name: /use this resume/i }));

    expect(screen.getByText('Grace Hopper')).toBeTruthy();
    expect(screen.getByText(/1 role/)).toBeTruthy();
    // Re-opening must show what they typed. A form that clears itself loses
    // work the candidate cannot get back from anywhere else.
    fireEvent.click(screen.getByRole('button', { name: /edit/i }));
    expect((screen.getByLabelText('Your name') as HTMLInputElement).value).toBe(
      'Grace Hopper',
    );
    expect((screen.getByLabelText('Company') as HTMLInputElement).value).toBe(
      'US Navy',
    );
    expect(
      (screen.getByLabelText('What you did') as HTMLTextAreaElement).value,
    ).toContain('Invented COBOL');
  });
});

/*
 * With a record, that IS the resume. Offering the document intake as an equal
 * choice would ask the candidate to decide, every single time, something the
 * product already knows the answer to.
 */
describe('IntakePanel — tailoring from the record', () => {
  const record = {
    owner_id: 'user-1',
    version: 2,
    resume: {
      name: 'Ada Lovelace',
      contact: {},
      links: [],
      summary: '',
      skills: [],
      experience: [
        {
          company: 'Acme Corp',
          title: 'Senior Engineer',
          start: '2021-03',
          end: 'Present',
          bullets: [],
          tech: [],
        },
      ],
      education: [],
      certifications: [],
    },
    sources: [],
    provenance: [],
    evidence: [],
    created_at: '2026-08-02T00:00:00.000Z',
    updated_at: '2026-08-02T00:00:00.000Z',
  };

  function renderWithRecord(onContinue = vi.fn()) {
    render(
      <IntakePanel
        client={stubClient()}
        record={record}
        onContinue={onContinue}
      />,
    );
    return { onContinue };
  }

  it('leads with the record and hides the document intake', async () => {
    renderWithRecord();
    expect(await screen.findByText('Your global resume')).toBeTruthy();
    expect(screen.getByText(/Ada Lovelace/)).toBeTruthy();

    // No dropzone, no builder, no saved-resume picker.
    expect(screen.queryByText(/upload your resume/i)).toBeNull();
    expect(
      screen.queryByRole('button', { name: /create a new one/i }),
    ).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('sends no document — the server reads the record it already holds', async () => {
    const { onContinue } = renderWithRecord();
    await screen.findByText('Your global resume');

    fireEvent.change(screen.getByLabelText('Job description'), {
      target: { value: 'senior SRE' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );

    await waitFor(() => expect(onContinue).toHaveBeenCalledTimes(1));
    expect(onContinue.mock.calls[0][0]).toBeNull();
  });

  it('reveals the document intake only when the owner overrides', async () => {
    renderWithRecord();
    await screen.findByText('Your global resume');

    fireEvent.click(screen.getByLabelText(/use a different resume/i));

    expect(screen.getByText(/upload your resume/i)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /create a new one/i }),
    ).toBeTruthy();
    expect(
      await screen.findByRole('radio', { name: /Senior Product Designer/ }),
    ).toBeTruthy();
  });

  it('does not leave an overriding choice armed after unchecking', async () => {
    const { onContinue } = renderWithRecord();
    await screen.findByText('Your global resume');

    fireEvent.click(screen.getByLabelText(/use a different resume/i));
    fireEvent.click(
      await screen.findByRole('radio', { name: /Senior Product Designer/ }),
    );
    fireEvent.click(screen.getByLabelText(/use a different resume/i));

    fireEvent.change(screen.getByLabelText('Job description'), {
      target: { value: 'senior SRE' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );

    await waitFor(() => expect(onContinue).toHaveBeenCalled());
    // Back to the record, not the resume picked behind the collapsed section.
    expect(onContinue.mock.calls[0][0]).toBeNull();
  });

  it('asks for a document when there is no record', async () => {
    render(<IntakePanel client={stubClient()} onContinue={vi.fn()} />);
    expect(await screen.findByText(/upload your resume/i)).toBeTruthy();
    expect(screen.queryByText('Your global resume')).toBeNull();
  });
});
