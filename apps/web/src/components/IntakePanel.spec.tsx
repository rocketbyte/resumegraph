import {
  fireEvent,
  render,
  screen,
  waitFor,
  act,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ResumeIntakeRequest } from '@resumegraph/core';
import { IntakePanel } from './IntakePanel';

const POSTING =
  'Senior SRE at Globex. Requirements: 5+ years running Kubernetes in production, Terraform, on-call ownership, incident reviews, and observability with Prometheus and Grafana. Nice to have: Go, AWS, and calm during outages.';

async function uploadFile(name = 'cv.txt') {
  const input = document.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;
  // The drop zone reads files asynchronously, as a browser does.
  await act(async () => {
    fireEvent.change(input, {
      target: { files: [new File(['resume'], name, { type: 'text/plain' })] },
    });
  });
}

function fillJob() {
  fireEvent.change(screen.getByLabelText('Job posting'), {
    target: { value: POSTING },
  });
}

const continueButton = () =>
  screen.getByRole('button', {
    name: /continue to interview/i,
  }) as HTMLButtonElement;

/** The panel takes no client: with the picker gone it makes no request. */
function renderPanel() {
  const onContinue =
    vi.fn<(resume: ResumeIntakeRequest | null, jobText: string) => void>();
  render(<IntakePanel onContinue={onContinue} />);
  return { onContinue };
}

describe('IntakePanel', () => {
  it('gates Continue until a resume and a job are both provided', async () => {
    renderPanel();
    await screen.findByText(/upload your resume/i);

    expect(continueButton().disabled).toBe(true);
    fillJob();
    expect(continueButton().disabled).toBe(true);

    await uploadFile();
    expect(continueButton().disabled).toBe(false);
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

    fireEvent.change(screen.getByLabelText('Job posting'), {
      target: { value: POSTING },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );

    await waitFor(() => expect(onContinue).toHaveBeenCalledTimes(1));
    const [resume] = onContinue.mock.calls[0];
    expect(resume).not.toBeNull();
    expect(resume && 'resume_text' in resume).toBe(true);
    const text = (resume as { resume_text: string }).resume_text;
    expect(text).toContain('Grace Hopper');
    expect(text).toContain('US Navy');
    expect(text).toContain('Wrote the first compiler');
    // One bullet per line, not one blob.
    expect(text).toContain('Invented COBOL');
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
      custom_sections: [],
      section_headings: {},
      achievements: [],
      courses: [],
      passions: [],
      languages: [],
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
    const view = render(
      <IntakePanel record={record} onContinue={onContinue} />,
    );
    return { onContinue, container: view.container };
  }

  it('sends no document — the server reads the record it already holds', async () => {
    const { onContinue } = renderWithRecord();
    await screen.findByText(/we’ll use/i);

    fireEvent.change(screen.getByLabelText('Job posting'), {
      target: { value: POSTING },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );

    await waitFor(() => expect(onContinue).toHaveBeenCalledTimes(1));
    expect(onContinue.mock.calls[0][0]).toBeNull();
  });

  it('reveals the document intake only when the owner overrides', async () => {
    renderWithRecord();
    await screen.findByText(/we’ll use/i);

    fireEvent.click(screen.getByLabelText(/upload a different resume/i));

    expect(screen.getByText(/upload your resume/i)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /create a new one/i }),
    ).toBeTruthy();
  });

  it('asks for a document when there is no record', async () => {
    render(<IntakePanel onContinue={vi.fn()} />);
    expect(await screen.findByText(/upload your resume/i)).toBeTruthy();
    expect(screen.queryByText(/we’ll use/i)).toBeNull();
  });
});
