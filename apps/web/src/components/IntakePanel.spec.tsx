import {
  fireEvent,
  render,
  screen,
  waitFor,
  act,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ResumeIntakeRequest } from '@cvgs/core';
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
  it('offers no paste field for the resume', async () => {
    renderPanel();
    await screen.findByText(/upload your resume/i);
    expect(screen.queryByLabelText('Paste resume')).toBeNull();
  });

  it('gates Continue until a resume and a job are both provided', async () => {
    renderPanel();
    await screen.findByText(/upload your resume/i);

    expect(continueButton().disabled).toBe(true);
    fillJob();
    expect(continueButton().disabled).toBe(true);

    await uploadFile();
    expect(continueButton().disabled).toBe(false);
  });

  it('offers no picker of previously tailored resumes', async () => {
    /*
     * Removed on purpose. It answered "which of my old resumes should this one
     * be based on?" — a question the career profile answers better, and the only
     * reason the panel made a request of its own.
     */
    renderPanel();
    await screen.findByText(/upload your resume/i);
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByText(/select existing/i)).toBeNull();
  });
});

/*
 * Creating a resume here, for someone with no file at all. Every other route in
 * assumed a document the candidate already had, so a first-time user without a
 * CV on disk could not start the product.
 */
describe('IntakePanel — create a resume', () => {
  it('offers it beside uploading by default, and not when turned off', () => {
    const { unmount } = render(<IntakePanel onContinue={vi.fn()} />);
    expect(
      screen.getByRole('button', { name: /create a new one/i }),
    ).toBeTruthy();
    unmount();

    render(<IntakePanel onContinue={vi.fn()} allowCreate={false} />);
    expect(
      screen.queryByRole('button', { name: /create a new one/i }),
    ).toBeNull();
    expect(screen.getByText(/upload your resume/i)).toBeTruthy();
  });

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

  it('treats a current role as ongoing rather than undated', async () => {
    const { onContinue } = renderPanel();
    fireEvent.click(
      await screen.findByRole('button', { name: /create a new one/i }),
    );
    fillOneRole();
    fireEvent.click(screen.getByLabelText(/i still work here/i));
    fireEvent.click(screen.getByRole('button', { name: /use this resume/i }));

    fireEvent.change(screen.getByLabelText('Job posting'), {
      target: { value: POSTING },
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

  it('leads with the record, with the document intake shut and inert', async () => {
    const { container } = renderWithRecord();
    const line = await screen.findByText(/we’ll use/i);
    /*
     * It says WHICH resume, not what is in it — the record's own screen is
     * where its contents belong. Scoped to the line, because the collapsed
     * intake below it legitimately says "roles" in its own copy.
     */
    expect(line.textContent).not.toMatch(/Ada Lovelace/);
    expect(line.textContent).not.toMatch(/role/i);

    /*
     * The intake is MOUNTED so its height can transition, and therefore has to
     * be inert: hidden by size alone it would still be tabbable and still
     * announced, which is worse than showing it.
     */
    const reveal = container.querySelector('.intake__reveal') as HTMLElement;
    expect(reveal.hasAttribute('data-open')).toBe(false);
    expect(reveal.hasAttribute('inert')).toBe(true);
    // And no picker, at any state.
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('states what will happen, then rules off how to change it', async () => {
    /*
     * The record is not an option that won a selection — it is simply what the
     * run is tailored from. So it reads as a sentence, and the rule is what
     * separates "this is what happens" from "here is how to change it".
     */
    const { container } = renderWithRecord();
    const statement = await screen.findByText(/we’ll use/i);
    const rule = container.querySelector('.intake__rule');
    const checkbox = screen.getByLabelText(/upload a different resume/i);

    expect(rule).toBeTruthy();
    // Statement, then rule, then the way to override it.
    expect(
      statement.compareDocumentPosition(rule as Node) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      (rule as Node).compareDocumentPosition(checkbox) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows the two halves meeting in the middle', async () => {
    /*
     * Arrows point INWARD from each side: nothing is sent one way, the resume
     * and the posting are read together to produce one document. A single arrow
     * would suggest a direction that does not exist.
     */
    const { container } = renderWithRecord();
    await screen.findByText(/we’ll use/i);

    expect(container.querySelector('.intake__combine')).toBeTruthy();
    // Decorative to the eye, explained to a screen reader.
    expect(
      screen.getByText(/read together to produce one tailored resume/i),
    ).toBeTruthy();
  });

  it('opens and closes by size, so the panel grows rather than snapping', async () => {
    /*
     * `grid-template-rows: 0fr -> 1fr` transitions to the content's OWN height,
     * where a max-height would need a guessed number and ease against it. It
     * only works while the element stays mounted, which is why closing toggles
     * an attribute rather than removing it.
     */
    const { container } = renderWithRecord();
    await screen.findByText(/we’ll use/i);
    const reveal = container.querySelector('.intake__reveal') as HTMLElement;

    fireEvent.click(screen.getByLabelText(/upload a different resume/i));
    expect(reveal.hasAttribute('data-open')).toBe(true);
    expect(reveal.hasAttribute('inert')).toBe(false);
    // The whole intake is inside it, so one transition covers all of it.
    expect(reveal.textContent).toMatch(/upload your resume/i);
    expect(reveal.textContent).toMatch(/create a new one/i);

    // Closing keeps it mounted — a height cannot transition from nothing.
    fireEvent.click(screen.getByLabelText(/upload a different resume/i));
    expect(container.querySelector('.intake__reveal')).toBe(reveal);
    expect(reveal.hasAttribute('data-open')).toBe(false);
  });

  it('quietens the source line when a different resume is chosen', async () => {
    /*
     * Dimmed rather than removed. Taking the sentence away would leave the
     * candidate to infer what the tick did; leaving it there, quietened, shows
     * them what they turned off.
     */
    renderWithRecord();
    const line = await screen.findByText(/we’ll use/i);
    expect(line.hasAttribute('data-inactive')).toBe(false);

    fireEvent.click(screen.getByLabelText(/upload a different resume/i));
    expect(line.hasAttribute('data-inactive')).toBe(true);
    // Still on screen, still readable.
    expect(screen.getByText(/we’ll use/i)).toBeTruthy();
  });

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

  it('does not leave an overriding choice armed after unchecking', async () => {
    const { onContinue } = renderWithRecord();
    await screen.findByText(/we’ll use/i);

    fireEvent.click(screen.getByLabelText(/upload a different resume/i));
    fireEvent.change(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      {
        target: {
          files: [new File(['cv'], 'other.txt', { type: 'text/plain' })],
        },
      },
    );
    fireEvent.click(screen.getByLabelText(/upload a different resume/i));

    fireEvent.change(screen.getByLabelText('Job posting'), {
      target: { value: POSTING },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /continue to interview/i }),
    );

    await waitFor(() => expect(onContinue).toHaveBeenCalled());
    // Back to the record, not the resume picked behind the collapsed section.
    expect(onContinue.mock.calls[0][0]).toBeNull();
  });

  it('asks for a document when there is no record', async () => {
    render(<IntakePanel onContinue={vi.fn()} />);
    expect(await screen.findByText(/upload your resume/i)).toBeTruthy();
    expect(screen.queryByText(/we’ll use/i)).toBeNull();
  });
});
