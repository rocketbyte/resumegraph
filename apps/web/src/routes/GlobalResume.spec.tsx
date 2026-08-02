import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  resolveTemplates,
  type CareerProfile,
  type ResumeObject,
} from '@cvgs/core';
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
  it('is told what the record is and offered a way to start one', async () => {
    mount(clientWith());
    expect(
      await screen.findByRole('heading', { level: 1, name: /global resume/i }),
    ).toBeTruthy();
    expect(await screen.findByText(/start your global resume/i)).toBeTruthy();
  });

  it('is not offered the build-from-a-document path that does not exist yet', async () => {
    // Absent, not disabled. A control that does nothing is worse than none —
    // `profile-ingestion` (#41) adds it.
    mount(clientWith());
    await screen.findByText(/start your global resume/i);
    expect(screen.queryByText(/upload/i)).toBeNull();
  });

  it('creates the record from a name alone, asking for nothing else', async () => {
    const put: CareerProfileClient['putCareerProfile'] = vi.fn(async (req) => ({
      ok: true as const,
      profile: profile({ version: req.base_version + 1 }),
    }));
    mount(clientWith({ putCareerProfile: put }));
    await screen.findByText(/start your global resume/i);

    fireEvent.change(screen.getByLabelText(/your name/i), {
      target: { value: 'Grace Hopper' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /create my global resume/i }),
    );

    await waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    const req = vi.mocked(put).mock.calls[0][0];
    expect(req.base_version).toBe(0);
    expect(req.resume.name).toBe('Grace Hopper');
  });

  it('starts the record with honestly empty sections, not example text', async () => {
    // Guidance that could be stored as a value would be indistinguishable from
    // something the candidate wrote, and would reach an employer.
    const put: CareerProfileClient['putCareerProfile'] = vi.fn(async () => ({
      ok: true as const,
      profile: profile(),
    }));
    mount(clientWith({ putCareerProfile: put }));
    await screen.findByText(/start your global resume/i);

    fireEvent.change(screen.getByLabelText(/your name/i), {
      target: { value: 'Grace Hopper' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /create my global resume/i }),
    );

    await waitFor(() => expect(put).toHaveBeenCalled());
    const { resume } = vi.mocked(put).mock.calls[0][0];
    expect(resume.summary).toBe('');
    expect(resume.experience).toEqual([]);
    expect(resume.skills).toEqual([]);
  });
});

describe('a candidate with a record', () => {
  it('shows the document and what it was built from', async () => {
    mount(clientWith({ getCareerProfile: async () => profile() }));
    expect(await screen.findByText('Ada Lovelace')).toBeTruthy();
    expect(screen.getByText('resume-2024.pdf')).toBeTruthy();
  });

  it('offers no way to export, download or print the record', async () => {
    // It is the record, not a document for an employer: longer than any
    // template's ATS guarantee holds for.
    mount(clientWith({ getCareerProfile: async () => profile() }));
    await screen.findByText('Ada Lovelace');
    expect(screen.queryByRole('button', { name: /download/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /export/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /print/i })).toBeNull();
  });

  it('explains the absence rather than leaving it to read as a bug', async () => {
    mount(clientWith({ getCareerProfile: async () => profile() }));
    await screen.findByText('Ada Lovelace');
    expect(screen.getByText(/not a document to send/i)).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /tailor it to a job/i }),
    ).toBeTruthy();
  });

  it('states the retention where the candidate can act on it', async () => {
    mount(clientWith({ getCareerProfile: async () => profile() }));
    await screen.findByText('Ada Lovelace');
    expect(screen.getByText(/kept until you delete it/i)).toBeTruthy();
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

  it('does not present an empty document as the candidate’s record', async () => {
    mount(
      clientWith({
        getCareerProfile: async () => {
          throw new Error('offline');
        },
      }),
    );
    await screen.findByText(/couldn’t load/i);
    expect(screen.queryByText(/start your global resume/i)).toBeNull();
  });
});

describe('deleting the record', () => {
  it('asks first, and says what stays', async () => {
    mount(clientWith({ getCareerProfile: async () => profile() }));
    await screen.findByText('Ada Lovelace');

    fireEvent.click(
      screen.getByRole('button', { name: /delete my global resume/i }),
    );
    expect(
      await screen.findByRole('heading', {
        name: /delete your global resume/i,
      }),
    ).toBeTruthy();
    expect(
      screen.getByText(/your account and your tailored resumes stay/i),
    ).toBeTruthy();
  });

  it('deletes nothing when the candidate keeps it', async () => {
    const remove = vi.fn(async () => undefined);
    mount(
      clientWith({
        getCareerProfile: async () => profile(),
        deleteCareerProfile: remove,
      }),
    );
    await screen.findByText('Ada Lovelace');

    fireEvent.click(
      screen.getByRole('button', { name: /delete my global resume/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /keep it/i }));
    expect(remove).not.toHaveBeenCalled();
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
      screen.getByRole('button', { name: /delete my global resume/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /delete it/i }));

    await waitFor(() => expect(remove).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/start your global resume/i)).toBeTruthy();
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
      screen.getByRole('button', { name: /add a resume to this record/i }),
    );
    fireEvent.click(await screen.findByText('Platform Engineer'));
    return client;
  }

  it('offers resumes made here first, and says they are free', async () => {
    const client = clientWith({ getCareerProfile: async () => profile() });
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
      screen.getByRole('button', { name: /add a resume to this record/i }),
    );

    expect(await screen.findByText('Platform Engineer')).toBeTruthy();
    expect(screen.getByText(/costs nothing/i)).toBeTruthy();
  });

  it('shows what would change before anything changes', async () => {
    const applyMerge = vi.fn(async () => profile());
    await reviewing({ applyMerge });
    expect(await screen.findByText(/adding .resume-2022\.pdf/i)).toBeTruthy();
    expect(applyMerge).not.toHaveBeenCalled();
  });

  it('pre-selects neither side of a disagreement', async () => {
    // A default IS the heuristic this feature refused, wearing a radio button.
    await reviewing();
    await screen.findByText(/these two documents disagree/i);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(radios.every((r) => !(r as HTMLInputElement).checked)).toBe(true);
  });

  it('will not apply until every disagreement is decided', async () => {
    await reviewing();
    await screen.findByText(/these two documents disagree/i);
    const apply = screen.getByRole('button', {
      name: /add to my global resume/i,
    });
    expect((apply as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getAllByRole('radio')[1]);
    expect((apply as HTMLButtonElement).disabled).toBe(false);
  });

  it('sends the candidate’s choice, exactly', async () => {
    const applyMerge = vi.fn(async () => profile());
    await reviewing({ applyMerge });
    await screen.findByText(/these two documents disagree/i);
    fireEvent.click(screen.getAllByRole('radio')[1]); // the incoming value
    fireEvent.click(
      screen.getByRole('button', { name: /add to my global resume/i }),
    );

    await waitFor(() => expect(applyMerge).toHaveBeenCalled());
    expect(vi.mocked(applyMerge).mock.calls[0][1]).toEqual({
      resolutions: [
        { existing: 'experience.0', field: 'end', keep: 'incoming' },
      ],
    });
  });

  it('discards without touching the record', async () => {
    const discardMerge = vi.fn(async () => undefined);
    const applyMerge = vi.fn(async () => profile());
    await reviewing({ discardMerge, applyMerge });
    await screen.findByText(/these two documents disagree/i);

    fireEvent.click(screen.getByRole('button', { name: /discard/i }));
    await waitFor(() => expect(discardMerge).toHaveBeenCalledWith('merge-1'));
    expect(applyMerge).not.toHaveBeenCalled();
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
      screen.getByRole('button', { name: /add a resume to this record/i }),
    );
    fireEvent.click(await screen.findByText('Platform Engineer'));

    // Asserted on the document's text: the message spans an <Alert> whose copy
    // wraps across elements, so a node-level matcher is the wrong tool.
    await waitFor(() =>
      expect(document.body.textContent).toContain('does not affect tailoring'),
    );
  });
});
