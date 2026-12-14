import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type {
  ApplicationSummary,
  ApplicationView,
  RunSummary,
} from '@resumegraph/core';
import type { TrackerClient } from '../api';
import { Popup, type PopupProps } from './Popup';

function renderPopup(
  over: Omit<Partial<PopupProps>, 'client'> & {
    client?: Partial<TrackerClient>;
  } = {},
) {
  const client: TrackerClient = {
    applications: vi.fn(async () => []),
    create: vi.fn(async () => ({ id: 'app-9' }) as ApplicationView),
    application: vi.fn(
      async () => ({ documents: [] }) as unknown as ApplicationView,
    ),
    resumes: vi.fn(async () => []),
    resume: vi.fn(async () => ({})),
    resumePdf: vi.fn(async () => ''),
    recordSubmission: vi.fn(async () => undefined),
    coverLetters: vi.fn(async () => []),
    coverLetterText: vi.fn(async () => ''),
    coverLetterPdf: vi.fn(async () => ''),
    addNote: vi.fn(async () => undefined),
    library: vi.fn(async () => []),
    tailorInBackground: vi.fn(async () => ({ kind: 'quota' as const })),
    runStatus: vi.fn(async () => 'done' as const),
    ...over.client,
  };
  const openTab = vi.fn();
  const download = vi.fn();
  render(
    <Popup
      signedIn={async () => ({ email: 'ana@example.com' })}
      signOut={async () => undefined}
      readTab={async () => ({
        url: 'https://www.linkedin.com/jobs/view/123/?trk=x',
        pageTitle: 'LinkedIn',
        title: 'Senior Accountant',
        company: 'Brightline Health',
        location: 'Austin, TX',
        remote: true,
        description: 'Own the monthly close.',
      })}
      autofill={async () => null}
      download={download}
      openTab={openTab}
      appUrl="https://app.example.com"
      extensionId="ext-1"
      {...over}
      client={client}
    />,
  );
  return { client, openTab, download };
}

describe('the extension popup', () => {
  it('saves the job on this page to the tracker, then opens it', async () => {
    const { client, openTab } = renderPopup();
    const role = (await screen.findByLabelText('Role')) as HTMLInputElement;
    expect(role.value).toBe('Senior Accountant');

    fireEvent.click(screen.getByRole('button', { name: 'Save to my tracker' }));
    await screen.findByText('Saved to your tracker');
    expect(client.create).toHaveBeenCalledWith({
      title: 'Senior Accountant',
      company: 'Brightline Health',
      location: 'Austin, TX',
      work_mode: 'remote',
      posting_url: 'https://www.linkedin.com/jobs/view/123',
      posting_text: 'Own the monthly close.',
      source: 'job_board',
      stage: 'applied',
      tags: [],
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Open in Resume Graph' }),
    );
    expect(openTab).toHaveBeenCalledWith(
      'https://app.example.com/applications/app-9',
    );
  });

  it('asks a signed-out candidate to connect, and reads nothing', async () => {
    const readTab = vi.fn(async () => null);
    const { openTab } = renderPopup({ signedIn: async () => null, readTab });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Connect my account' }),
    );
    expect(openTab).toHaveBeenCalledWith(
      'https://app.example.com/extension/connect?ext=ext-1',
    );
    expect(readTab).not.toHaveBeenCalled();
  });

  it('shows the details it will use, fills the form with the linked resume and its letter, then records it', async () => {
    const autofill = vi.fn(async (request: { mode: string }) =>
      request.mode === 'detect'
        ? {
            fields: ['email', 'phone'],
            upload: true,
            letter: true,
            requiredLeft: 0,
          }
        : {
            fields: ['firstName', 'email', 'phone'],
            upload: true,
            letter: true,
            requiredLeft: 2,
          },
    ) as unknown as PopupProps['autofill'];
    const resumes = [
      {
        run_id: 'run-new',
        created_at: '2026-12-10T00:00:00Z',
        status: 'done',
        name: 'Newest',
      },
      {
        run_id: 'run-linked',
        created_at: '2026-12-01T00:00:00Z',
        status: 'done',
        name: 'For Brightline',
      },
    ] as RunSummary[];
    const { client } = renderPopup({
      autofill,
      client: {
        applications: vi.fn(async () => [
          {
            id: 'app-3',
            title: 'Senior Accountant',
            company: 'Brightline Health',
            posting_url: 'https://boards.greenhouse.io/brightline/jobs/123',
          } as ApplicationSummary,
        ]),
        application: vi.fn(
          async () =>
            ({
              documents: [
                {
                  kind: 'resume',
                  id: 'run-linked',
                  linked_at: '2026-12-02T00:00:00Z',
                },
              ],
            }) as unknown as ApplicationView,
        ),
        resumes: vi.fn(async () => resumes),
        resume: vi.fn(async () => ({
          name: 'Ana López',
          contact: { email: 'ana@example.com', phone: '+1 512 555 0100' },
        })),
        resumePdf: vi.fn(async () => 'JVBERi0='),
        coverLetters: vi.fn(async () => [
          {
            id: 'letter-1',
            run_id: 'run-linked',
            created_at: '2026-12-02T00:00:00Z',
            target_role: 'Senior Accountant',
          },
        ]),
        coverLetterText: vi.fn(async () => 'Dear hiring team,'),
        coverLetterPdf: vi.fn(async () => 'JVBERi1='),
      },
      readTab: async () => ({
        url: 'https://boards.greenhouse.io/brightline/jobs/123',
        pageTitle: 'Senior Accountant',
      }),
    });

    const resume = (await screen.findByLabelText(
      'Resume',
    )) as HTMLSelectElement;
    expect(resume.value).toBe('run-linked');
    /* Before anything is filled: the candidate's own details, and a gap named. */
    /* One detail per row, copied exactly with one click. */
    const writeText = vi.fn(async () => undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Copy Email: ana@example.com',
      }),
    );
    expect(writeText).toHaveBeenCalledWith('ana@example.com');
    fireEvent.click(screen.getByRole('button', { name: /^Show all details/ }));
    expect(screen.getAllByText('Not in this resume').length).toBeGreaterThan(0);
    expect(
      (screen.getByLabelText('Cover letter') as HTMLSelectElement).value,
    ).toBe('letter-1');

    fireEvent.click(screen.getByRole('button', { name: 'Fill the form' }));
    await screen.findByText('Check the form, then submit it');
    expect(autofill).toHaveBeenLastCalledWith({
      mode: 'fill',
      values: expect.objectContaining({
        firstName: 'Ana',
        lastName: 'López',
        email: 'ana@example.com',
      }),
      file: { name: 'Ana López - Resume.pdf', base64: 'JVBERi0=' },
      letter: {
        file: { name: 'Ana López - Cover Letter.pdf', base64: 'JVBERi1=' },
        text: 'Dear hiring team,',
      },
    });
    expect(
      screen.getByText('Required questions left for you: 2.'),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'I submitted it — mark as applied' }),
    );
    await screen.findByText('Marked as applied in your tracker');
    expect(client.recordSubmission).toHaveBeenCalledWith(
      'app-3',
      'run-linked',
      'letter-1',
    );
    expect(client.create).not.toHaveBeenCalled();
  });

  it('never offers to fill a form on LinkedIn', async () => {
    const autofill = vi.fn(async () => ({
      fields: ['email', 'phone'],
      upload: true,
      requiredLeft: 0,
    })) as unknown as PopupProps['autofill'];
    renderPopup({ autofill });
    await screen.findByLabelText('Role');
    expect(autofill).not.toHaveBeenCalled();
  });

  it('lists my resumes, downloads one as a PDF, and opens one waiting for answers', async () => {
    const { client, openTab, download } = renderPopup({
      client: {
        library: vi.fn(
          async () =>
            [
              {
                run_id: 'run-1',
                created_at: '2026-12-10T00:00:00Z',
                status: 'done',
                name: 'For Brightline',
              },
              {
                run_id: 'run-2',
                created_at: '2026-12-11T00:00:00Z',
                status: 'awaiting_answers',
                target_role: 'Controller',
              },
            ] as RunSummary[],
        ),
        resumePdf: vi.fn(async () => 'JVBERi0='),
      },
    });
    await screen.findByLabelText('Role');
    fireEvent.click(screen.getByRole('tab', { name: 'My resumes' }));

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Download For Brightline as PDF',
      }),
    );
    await vi.waitFor(() =>
      expect(download).toHaveBeenCalledWith('For Brightline.pdf', 'JVBERi0='),
    );
    expect(client.resumePdf).toHaveBeenCalledWith('run-1');
    /* Not finished: nothing to download, and it opens on its questions. */
    expect(
      screen.queryByRole('button', { name: 'Download Controller as PDF' }),
    ).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Open Controller in Resume Graph' }),
    );
    expect(openTab).toHaveBeenCalledWith(
      'https://app.example.com/resumes/run-2/interview',
    );
  });
});
