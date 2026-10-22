import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  resolveTemplates,
  type CareerProfile,
  type ResumeObject,
} from '@resumegraph/core';
import type {
  AddSourceResult,
  CareerProfileClient,
  TemplateClient,
} from '../api.js';
import { GlobalResume } from './GlobalResume.js';

/**
 * `/global-resume` — the candidate's career record (`global-resume-surface`, #40).
 *
 * The properties worth defending are the ones a candidate would be hurt by:
 * the record is never presented as a document to send, a refused save does not
 * lose their typing, deleting is scoped and confirmed, and creating a record
 * costs nothing.
 */

const RESUME: ResumeObject = {
  name: 'Ada Lovelace',
  contact: { email: 'ada@example.com' },
  links: [],
  custom_sections: [],
  section_headings: {},
  achievements: [],
  courses: [],
  passions: [],
  languages: [],
  summary: 'Operated resilient infrastructure.',
  skills: [],
  experience: [
    {
      company: 'Acme',
      title: 'SRE',
      start: '2020-01',
      end: 'Present',
      bullets: ['Cut p99 latency 40%'],
      tech: [],
    },
  ],
  education: [],
  certifications: [],
};

function profile(over: Partial<CareerProfile> = {}): CareerProfile {
  return {
    owner_id: 'owner-1',
    version: 1,
    resume: RESUME,
    sources: [
      {
        id: 'src-1',
        kind: 'upload',
        label: 'resume-2024.pdf',
        added_at: '2026-06-12T00:00:00.000Z',
      },
    ],
    provenance: [{ path: 'summary', source_ids: ['src-1'] }],
    evidence: [],
    created_at: '2026-06-12T00:00:00.000Z',
    updated_at: '2026-06-12T00:00:00.000Z',
    ...over,
  };
}

/** The real catalog, resolved with no operator overrides — as the rail sees it. */
const templateClient: TemplateClient = {
  listTemplates: async () => resolveTemplates(),
};

function clientWith(over: Partial<CareerProfileClient> = {}) {
  const client: CareerProfileClient = {
    getCareerProfile: async () => null,
    putCareerProfile: async (req) => ({
      ok: true,
      profile: profile({ resume: req.resume, version: req.base_version + 1 }),
    }),
    deleteCareerProfile: async () => undefined,
    addSource: async () => ({ ok: false, reason: 'failed' }),
    applyMerge: async () => profile(),
    discardMerge: async () => undefined,
    ...over,
  };
  return client;
}

/** No network: the runs list the "add a resume" panel offers is injected. */
const resumeClient = { listRuns: async () => [] };

function mount(client: CareerProfileClient) {
  return render(
    <MemoryRouter initialEntries={['/global-resume']}>
      <GlobalResume
        client={client}
        templateClient={templateClient}
        resumeClient={resumeClient}
      />
    </MemoryRouter>,
  );
}

describe('a candidate with no record', () => {
  it('is pointed at tailoring, which is what creates it', async () => {
    mount(clientWith());
    const link = await screen.findByRole('link', {
      name: /tailor a resume to a job/i,
    });
    expect(link.getAttribute('href')).toBe('/resumes/new');
  });
});

describe('a candidate with a record', () => {
  it('shows the document', async () => {
    mount(clientWith({ getCareerProfile: async () => profile() }));
    expect(await screen.findByText('Ada Lovelace')).toBeTruthy();
  });
});

describe('failures', () => {
  it('says the record could not be loaded and offers a retry', async () => {
    mount(
      clientWith({
        getCareerProfile: async () => {
          throw new Error('offline');
        },
      }),
    );
    expect(await screen.findByText(/couldn’t load/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy();
  });
});

describe('deleting the record', () => {
  it('asks first, and says what stays', async () => {
    mount(clientWith({ getCareerProfile: async () => profile() }));
    await screen.findByText('Ada Lovelace');

    fireEvent.click(
      screen.getByRole('button', { name: /delete my career profile/i }),
    );
    expect(
      await screen.findByRole('heading', {
        name: /delete your career profile/i,
      }),
    ).toBeTruthy();
    expect(
      screen.getByText(/your account and your tailored resumes stay/i),
    ).toBeTruthy();
  });

  it('returns to the empty state once deleted', async () => {
    const remove = vi.fn(async () => undefined);
    mount(
      clientWith({
        getCareerProfile: async () => profile(),
        deleteCareerProfile: remove,
      }),
    );
    await screen.findByText('Ada Lovelace');

    fireEvent.click(
      screen.getByRole('button', { name: /delete my career profile/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(remove).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByRole('heading', { name: /no career profile yet/i }),
    ).toBeTruthy();
  });
});

describe('folding a resume into the record', () => {
  const finishedRun = {
    run_id: 'run-1',
    created_at: '2026-06-01T00:00:00.000Z',
    target_role: 'Platform Engineer',
    status: 'done' as const,
  };

  const proposal = {
    merge_id: 'merge-1',
    summary: {
      new_entries: 1,
      matched_entries: 1,
      duplicate_bullets: 2,
      new_bullets: 3,
      new_details: 0,
      conflicts: 1,
    },
    conflicts: [
      {
        existing: 'experience.0',
        incoming: 'experience.0',
        field: 'end' as const,
        existing_value: '2023-06',
        incoming_value: '2023-09',
      },
    ],
    source_label: 'resume-2022.pdf',
    expires_at: '2026-08-02T00:00:00.000Z',
  };

  /**
   * Reach the review screen through the run path — a plain button, and the case
   * that costs nothing, so it is the one most candidates will actually take.
   */
  async function reviewing(over: Partial<CareerProfileClient> = {}) {
    const client = clientWith({
      getCareerProfile: async () => profile(),
      addSource: async (): Promise<AddSourceResult> => ({
        ok: true,
        proposal,
      }),
      ...over,
    });
    render(
      <MemoryRouter initialEntries={['/global-resume']}>
        <GlobalResume
          client={client}
          templateClient={templateClient}
          resumeClient={{ listRuns: async () => [finishedRun] }}
        />
      </MemoryRouter>,
    );
    await screen.findByText('Ada Lovelace');
    fireEvent.click(
      screen.getByRole('button', {
        name: /add a resume to your career profile/i,
      }),
    );
    fireEvent.click(await screen.findByText('Platform Engineer'));
    return client;
  }

  it('will not apply until every disagreement is decided', async () => {
    await reviewing();
    await screen.findByText(/these two documents disagree/i);
    const apply = screen.getByRole('button', {
      name: /add to my career profile/i,
    });
    expect((apply as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getAllByRole('radio')[1]);
    expect((apply as HTMLButtonElement).disabled).toBe(false);
  });

  it('sends the candidate’s choice, exactly', async () => {
    const applyMerge: CareerProfileClient['applyMerge'] = vi.fn(async () =>
      profile(),
    );
    await reviewing({ applyMerge });
    await screen.findByText(/these two documents disagree/i);
    fireEvent.click(screen.getAllByRole('radio')[1]); // the incoming value
    fireEvent.click(
      screen.getByRole('button', { name: /add to my career profile/i }),
    );

    await waitFor(() => expect(applyMerge).toHaveBeenCalled());
    expect(vi.mocked(applyMerge).mock.calls[0][1]).toEqual({
      resolutions: [
        { existing: 'experience.0', field: 'end', keep: 'incoming' },
      ],
    });
  });

  it('says which allowance ran out, and that tailoring is unaffected', async () => {
    const client = clientWith({
      getCareerProfile: async () => profile(),
      addSource: async (): Promise<AddSourceResult> => ({
        ok: false,
        reason: 'quota_exceeded',
      }),
    });
    render(
      <MemoryRouter initialEntries={['/global-resume']}>
        <GlobalResume
          client={client}
          templateClient={templateClient}
          resumeClient={{ listRuns: async () => [finishedRun] }}
        />
      </MemoryRouter>,
    );
    await screen.findByText('Ada Lovelace');
    fireEvent.click(
      screen.getByRole('button', {
        name: /add a resume to your career profile/i,
      }),
    );
    fireEvent.click(await screen.findByText('Platform Engineer'));

    // Asserted on the document's text: the message spans an <Alert> whose copy
    // wraps across elements, so a node-level matcher is the wrong tool.
    await waitFor(() =>
      expect(document.body.textContent).toContain(
        'You can still tailor resumes',
      ),
    );
  });
});
