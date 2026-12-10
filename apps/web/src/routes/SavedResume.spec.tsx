import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { RunJobView, RunView } from '@resumegraph/core';
import { cheapestPlanGranting } from '@resumegraph/core';
import type {
  AccountClient,
  AddSourceResult,
  CareerProfileClient,
  ResumeClient,
} from '../api.js';
import { SavedResume } from './SavedResume';

const RESULT: RunView['result'] = {
  resume_object: {
    name: 'Starlin Gil Cruz',
    contact: { email: 'me@example.com' },
    links: [],
    headline: 'Senior Software Engineer',
    summary: 'Ten years building backend platforms.',
    skills: [{ category: 'Backend', items: ['Node.js'] }],
    experience: [
      {
        company: 'Doral Health',
        title: 'Senior Software Engineer',
        start: '2024-02',
        end: 'Present',
        bullets: ['Designed NestJS microservices.'],
        tech: [],
      },
    ],
    education: [],
    certifications: [],
  },
  changes: [],
  answer_placements: [],
  still_missing: [],
};

function run(over: Partial<RunView> = {}): RunView {
  return {
    run_id: 'r1',
    status: 'done',
    match_score: 54,
    match_score_after: 72,
    result: RESULT,
    ...over,
  } as RunView;
}

/**
 * `plan` decides the export entitlement. `free` is the default because an
 * unentitled account is the one that must not be shown a working export.
 */
function mount(view: RunView, plan: 'free' | 'starter' = 'free') {
  const client = { getRun: async () => view } as unknown as ResumeClient;
  const account = {
    getUsage: async () => ({ plan }),
  } as unknown as AccountClient;
  return render(
    <MemoryRouter initialEntries={['/resumes/r1']}>
      <Routes>
        <Route
          path="/resumes/:id"
          element={<SavedResume client={client} accountClient={account} />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

const ready = () => waitFor(() => screen.getByText('Tailored resume'));

describe('what the resume was tailored for', () => {
  it('names the role and the company', async () => {
    mount(
      run({
        job: {
          title: 'Senior Backend Engineer',
          company: 'Acme Health',
          seniority: 'senior',
          keywords: [],
        },
      }),
    );
    await ready();
    expect(
      screen.getByText(/Senior Backend Engineer · Acme Health/),
    ).toBeTruthy();
  });

  it('states the status and offers no editor when nothing was produced', async () => {
    // Absent, not disabled: there is nothing to edit, so there is no control
    // to disable.
    mount(run({ result: undefined, status: 'failed' }));
    await ready();
    expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull();
    /*
     * Said in words, not in the stored value. This used to assert the literal
     * string `failed` appearing twice — which was the test confirming that a
     * node name reached the page, in a sentence reading "This resume is failed".
     */
    expect(screen.getByText('Didn’t finish')).toBeTruthy();
    expect(
      screen.getByText(/didn’t finish, so there’s nothing to show/i),
    ).toBeTruthy();
    expect(screen.queryByText('failed')).toBeNull();
  });
});

describe('the account of how it was made', () => {
  const withEvidence = () =>
    run({
      result: {
        ...RESULT,
        changes: ['Rewrote the summary to lead with backend strength.'],
        still_missing: ['5+ years managing a distributed team'],
      },
    });

  it('shows what the writer changed, beside the score', async () => {
    mount(withEvidence());
    await ready();
    const column = within(
      screen.getByRole('region', { name: 'How this resume was tailored' }),
    );
    expect(
      column.getByText(/Rewrote the summary to lead with backend strength/),
    ).toBeTruthy();
  });
});

describe('the score', () => {
  it('leads with the tailored match', async () => {
    mount(run());
    await ready();
    // The ring and its label both carry the figure.
    expect(screen.getAllByText('72%').length).toBeGreaterThan(0);
  });
});

describe('what can be done with it', () => {
  /*
   * The reference design puts Export beside Edit. It is gated: choosing a
   * template and editing are free, exporting is not — and the gate falls closed,
   * so a usage read that fails cannot silently unlock a paid format.
   */
  it('offers the download beside the editor, in the formats the editor offers', async () => {
    mount(run(), 'starter');
    await ready();
    fireEvent.click(screen.getByRole('button', { name: /download/i }));
    // Waited for, because the entitlement arrives on its own request.
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: /PDF/ })).toBeTruthy(),
    );
    expect(screen.getByRole('menuitem', { name: /plain text/i })).toBeTruthy();
  });

  /*
   * An unentitled account still SEES the control — it opens onto what unlocks
   * it and the way there, which is the pattern the editor already sets. A
   * control that is simply missing teaches nothing.
   */
  it('offers a free account the watermarked PDF and names what removes the mark', async () => {
    mount(run({ funded_by: 'grant' }), 'free');
    await ready();
    fireEvent.click(screen.getByRole('button', { name: /download/i }));
    /*
     * Named from the CATALOG, not written into the test. Asserting the literal
     * "Starter" is what let the paywall go on advertising a retired plan: the
     * test agreed with the bug.
     */
    const unlock = cheapestPlanGranting('template_export');
    expect(
      screen.getByRole('menuitem', { name: /PDF with watermark/i }),
    ).toBeTruthy();
    expect(
      screen.getByText(new RegExp(`from ${unlock!.details.name}`, 'i')),
    ).toBeTruthy();
    // The free plan promises plain text.
    expect(screen.getByRole('menuitem', { name: /plain text/i })).toBeTruthy();
  });

  it('downloads a resume paid for with a credit without the mark, on a free account', async () => {
    mount(run({ funded_by: 'credit' }), 'free');
    await ready();
    fireEvent.click(screen.getByRole('button', { name: /download/i }));
    expect(screen.getByRole('menuitem', { name: /^PDF/ })).toBeTruthy();
    expect(screen.queryByRole('menuitem', { name: /watermark/i })).toBeNull();
  });
});

/**
 * A document nobody generated does not say it was generated.
 *
 * The header announced every document as "Tailored resume · Generated". For one
 * the candidate started from a blank page and wrote themselves, neither word is
 * true — and claiming otherwise on the page they are about to send an employer
 * is the product describing work it did not do.
 */
describe('a resume started from scratch', () => {
  it('is not called tailored, and is not badged as generated', async () => {
    mount(run({ origin: 'scratch', status: 'done' }));
    expect(await screen.findByRole('heading', { name: 'Resume' })).toBeTruthy();
    expect(screen.queryByText('Generated')).toBeNull();
  });
});

/**
 * The gaps a candidate can still close.
 *
 * "Still not evidenced" was a list with no verb: the product told someone their
 * resume did not prove three things and offered them nothing to do about it.
 * The requirements nobody was ASKED about are the ones where more information
 * would change the document.
 */
describe('closing the gaps', () => {
  const withGaps = (over: Partial<RunView> = {}) =>
    run({
      result: {
        ...RESULT,
        still_missing: ['Terraform in production'],
      },
      ...over,
    });

  it('offers a way to answer when the run still has questions', async () => {
    mount(
      withGaps({
        questions: [
          {
            requirement_id: 'terraform',
            requirement: 'Terraform',
            priority: 'must_have',
            evidence: 'none',
            question: 'Have you used Terraform?',
            role_options: [],
          },
        ],
      }),
    );
    await ready();

    const offer = await screen.findByRole('link', {
      name: /tell us where/i,
    });
    expect(offer.getAttribute('href')).toBe('/resumes/r1/interview');
  });
});

describe('the job posting this resume was written for', () => {
  const JOB: RunView['job'] = {
    title: 'Senior Backend Engineer',
    company: 'Acme Health',
    seniority: 'senior',
    keywords: [],
  };

  const POSTING: RunJobView = {
    run_id: 'r1',
    text: [
      'We are hiring an engineer',
      'to run our platform.',
      '',
      'Requirements:',
      '- Operate Kubernetes in production',
      '- Manage infrastructure with Terraform',
    ].join('\n'),
    title: 'Senior Backend Engineer',
    company: 'Acme Health',
    seniority: 'senior',
    requirements: [
      {
        requirement_id: 'k8s',
        text: 'Operate Kubernetes in production',
        priority: 'must_have',
        keywords: ['Kubernetes'],
        evidence: 'strong',
        covered: true,
      },
      {
        requirement_id: 'tf',
        text: 'Manage infrastructure with Terraform',
        priority: 'must_have',
        keywords: ['Terraform'],
        evidence: 'none',
        covered: false,
      },
    ],
  };

  /** Mounts the preview, recording every posting fetch so "not until opened"
      is an assertion about requests rather than about pixels. */
  function mountJob(
    view: RunView,
    opts: { entry?: string; job?: () => Promise<RunJobView> } = {},
  ) {
    const calls: string[] = [];
    const client = {
      getRun: async () => view,
      getRunJob: async (runId: string) => {
        calls.push(runId);
        return opts.job ? await opts.job() : POSTING;
      },
    } as unknown as ResumeClient;
    const account = {
      getUsage: async () => ({ plan: 'free' }),
    } as unknown as AccountClient;
    const ui = render(
      <MemoryRouter initialEntries={[opts.entry ?? '/resumes/r1']}>
        <Routes>
          <Route
            path="/resumes/:id"
            element={
              <>
                <SavedResume client={client} accountClient={account} />
                <Address />
              </>
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    return { ...ui, calls };
  }

  /*
   * The address, made assertable. `MemoryRouter` keeps its own history, so
   * `window.location` says nothing about it — and the whole claim of this
   * change is that the posting's open state lives in the URL, which is not
   * worth asserting through the pixels it happens to produce.
   */
  function Address() {
    return <output data-testid="address">{useLocation().search}</output>;
  }

  const openControl = () =>
    screen.getByRole('button', { name: 'View job posting' });

  it('shows the posting text and marks the requirements on it', async () => {
    mountJob(run({ job: JOB }));
    await ready();
    fireEvent.click(openControl());

    const dialog = await screen.findByRole('dialog');
    // The original text, re-flowed: the two hard-wrapped lines are one sentence.
    // Awaited: the dialog opens before its posting has arrived.
    expect(
      await within(dialog).findByText(
        /We are hiring an engineer to run our platform\./,
      ),
    ).toBeTruthy();

    // Evidenced and gap are marked differently, so the two are distinguishable
    // by something a test — and a reader — can tell apart.
    const kubernetes = within(dialog).getByText('Kubernetes');
    const terraform = within(dialog).getByText('Terraform');
    expect(kubernetes.dataset['status']).toBe('evidenced');
    expect(terraform.dataset['status']).toBe('gap');
  });

  it('reports a failed load rather than showing an empty posting', async () => {
    mountJob(run({ job: JOB }), {
      job: () => Promise.reject(new Error('boom')),
    });
    await ready();
    fireEvent.click(openControl());
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText(/couldn’t load the job posting/i),
    ).toBeTruthy();
  });
});

/*
 * The offer to keep what the interview uncovered. It used to live only on the
 * review drawn inside the tailoring flow, so a resume opened again later never
 * offered it.
 */
describe('adding the experience to the career profile', () => {
  const proposed: AddSourceResult = {
    ok: true,
    proposal: {
      merge_id: 'merge-1',
      summary: {
        new_entries: 1,
        matched_entries: 0,
        duplicate_bullets: 0,
        new_bullets: 2,
        new_details: 0,
        conflicts: 0,
      },
      conflicts: [],
      source_label: 'Senior SRE',
      expires_at: '2026-08-03T00:00:00.000Z',
    },
  };

  function mountWith(
    addSource: CareerProfileClient['addSource'],
    { justTailored = false, view = run() } = {},
  ) {
    const client = { getRun: async () => view } as unknown as ResumeClient;
    const account = {
      getUsage: async () => ({ plan: 'free' }),
    } as unknown as AccountClient;
    const profile = { addSource } as unknown as CareerProfileClient;
    return render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/resumes/r1',
            state: justTailored ? { tailoredAt: 1 } : null,
          },
        ]}
      >
        <Routes>
          <Route
            path="/resumes/:id"
            element={
              <SavedResume
                client={client}
                accountClient={account}
                profileClient={profile}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
  }

  it('sends the run and hands off to the merge review', async () => {
    const addSource = vi.fn(async () => proposed);
    mountWith(addSource);
    await ready();

    fireEvent.click(
      screen.getByRole('button', { name: /add to career profile/i }),
    );

    expect(await screen.findByText(/ready to review/i)).toBeTruthy();
    expect(addSource).toHaveBeenCalledWith({ run_id: 'r1' });
    expect(screen.getByText(/nothing has changed/i)).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /review the changes/i }),
    ).toBeTruthy();
  });

  it('says nothing changed when the allowance is spent or it fails', async () => {
    mountWith(async () => ({ ok: false, reason: 'quota_exceeded' }), {
      justTailored: true,
    });
    await ready();
    fireEvent.click(
      screen.getByRole('button', { name: /add to career profile/i }),
    );
    expect(
      await screen.findByText(/reached your (limit|allowance) for adding/i),
    ).toBeTruthy();

    cleanup();
    mountWith(async () => ({ ok: false, reason: 'failed' }), {
      justTailored: true,
    });
    await ready();
    fireEvent.click(
      screen.getByRole('button', { name: /add to career profile/i }),
    );
    expect(
      await screen.findByText(/career profile hasn’t changed/i),
    ).toBeTruthy();
  });
});
