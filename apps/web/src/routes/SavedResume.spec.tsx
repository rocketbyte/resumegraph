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
import type { RunJobView, RunView } from '@cvgs/core';
import { cheapestPlanGranting } from '@cvgs/core';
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

  it('omits provenance rather than showing an empty field', async () => {
    // A run without a parsed job is not a broken run — it simply has nothing
    // to say here, and a dangling separator would look like a bug.
    mount(run({ job: undefined }));
    await ready();
    expect(screen.queryByText(/·/)).toBeNull();
  });

  it('offers the editor for a resume, and not for a run without one', async () => {
    mount(run());
    await ready();
    expect(screen.getByRole('link', { name: 'Edit' })).toBeTruthy();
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
      screen.getByText(/didn’t finish, so there’s no resume/i),
    ).toBeTruthy();
    expect(screen.queryByText('failed')).toBeNull();
  });

  it('does not claim anything about the allowance on a failed run', async () => {
    /*
     * A run that fails during ANALYSIS is refunded (`meter.release`); one that
     * fails while WRITING is not. `status: 'failed'` cannot tell them apart, so
     * a sentence about charging would be true for one candidate and false for
     * the other.
     */
    mount(run({ result: undefined, status: 'failed' }));
    await ready();
    expect(screen.queryByText(/charged|refund|allowance/i)).toBeNull();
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

  it('states what it could not evidence, rather than hiding it', async () => {
    mount(withEvidence());
    await ready();
    expect(
      screen.getByText('5+ years managing a distributed team'),
    ).toBeTruthy();
  });

  it('counts both, so the score is not the only figure on the page', async () => {
    mount(withEvidence());
    await ready();
    expect(screen.getByText('Changes made')).toBeTruthy();
    expect(screen.getByText('Gaps left')).toBeTruthy();
  });

  /*
   * A run predating these fields is the common case here, not the edge case.
   * "0 changes" would report a failure that never happened.
   */
  it('shows no empty panel and no zero when the run recorded neither', async () => {
    mount(run());
    await ready();
    expect(screen.queryByText('Changes made')).toBeNull();
    expect(screen.queryByText('Gaps left')).toBeNull();
    expect(screen.queryByText(/key improvements/i)).toBeNull();
  });

  /*
   * The reference design this page was modelled on shows a "KEYWORDS 28 / 34"
   * tile, and the page shows REQUIREMENTS instead. `job.keywords` is capped at
   * eight for display, so a keyword denominator would mean "how many we show
   * you" while reading as "how many the posting has" — and matching the
   * keywords against the resume to derive one gives "Go" matching "Google" on
   * the page whose whole subject is not overstating things. This assertion is
   * what stops the next person holding that design from adding it back.
   */
  it('presents no keyword figure, whatever the run carries', async () => {
    mount(
      run({
        requirements_total: 31,
        requirements_evidenced: 24,
        job: {
          title: 'Senior Backend Engineer',
          company: 'Acme Health',
          seniority: 'senior',
          keywords: ['Node.js', 'PostgreSQL', 'GCP'],
        },
      }),
    );
    await ready();
    const column = within(
      screen.getByRole('region', { name: 'How this resume was tailored' }),
    );
    expect(column.queryByText(/keywords/i)).toBeNull();
    // The one `n / m` on this card is the audit's own requirement count.
    expect(column.getByText('24 / 31')).toBeTruthy();
    expect(column.getByText('Requirements')).toBeTruthy();
  });

  /*
   * Both or neither. A run whose posting was never parsed has no audit to count
   * against, and half the figure is a number nobody can read.
   */
  it('falls back to the change count when there is no audit to count', async () => {
    mount(withEvidence());
    await ready();
    const column = within(
      screen.getByRole('region', { name: 'How this resume was tailored' }),
    );
    expect(column.queryByText('Requirements')).toBeNull();
    expect(column.getByText('Changes made')).toBeTruthy();
  });
});

describe('the score', () => {
  it('leads with the tailored match', async () => {
    mount(run());
    await ready();
    // The ring and its label both carry the figure.
    expect(screen.getAllByText('72%').length).toBeGreaterThan(0);
  });

  /*
   * `tailored-match-score` (#27) requires the fallback to be LABELLED as the
   * original's. An unlabelled number is the exact failure that change fixed.
   */
  it('falls back to the original score, labelled as the original', async () => {
    mount(run({ match_score_after: undefined }));
    await ready();
    expect(screen.getByText('54%')).toBeTruthy();
    expect(screen.getByText(/original match score/i)).toBeTruthy();
  });
});

describe('what can be done with it', () => {
  /*
   * The reference design puts Export beside Edit. It is gated: choosing a
   * template and editing are free, exporting is not — and the gate falls closed,
   * so a usage read that fails cannot silently unlock a paid format.
   */
  it('offers export beside the editor, in the formats the editor offers', async () => {
    mount(run(), 'starter');
    await ready();
    fireEvent.click(screen.getByRole('button', { name: /export/i }));
    // Waited for, because the entitlement arrives on its own request.
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: /PDF/ })).toBeTruthy(),
    );
    expect(screen.getByRole('menuitem', { name: /plain text/i })).toBeTruthy();
  });

  it('offers neither for a run that produced no resume', async () => {
    mount(run({ result: undefined, status: 'failed' }), 'starter');
    await ready();
    expect(screen.queryByRole('button', { name: /export/i })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull();
  });

  /*
   * An unentitled account still SEES the control — it opens onto what unlocks
   * it and the way there, which is the pattern the editor already sets. A
   * control that is simply missing teaches nothing.
   */
  it('names what unlocks export rather than hiding it', async () => {
    mount(run(), 'free');
    await ready();
    fireEvent.click(screen.getByRole('button', { name: /export/i }));
    /*
     * Named from the CATALOG, not written into the test. Asserting the literal
     * "Starter" is what let the paywall go on advertising a retired plan: the
     * test agreed with the bug.
     */
    const unlock = cheapestPlanGranting('template_export');
    expect(
      screen.getByText(
        new RegExp(`included from ${unlock!.details.name}`, 'i'),
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('menuitem', { name: /pdf/i })).toBeNull();
  });
});

describe('when it last moved', () => {
  it('says how long ago, beside the posting', async () => {
    mount(
      run({
        updated_at: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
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
      screen.getByText(
        /Senior Backend Engineer · Acme Health · updated 4 minutes ago/,
      ),
    ).toBeTruthy();
  });

  /*
   * A run stored before the field existed. Saying nothing about when it changed
   * beats printing "updated Invalid Date" next to a resume.
   */
  it('says nothing rather than something wrong when the run has no timestamp', async () => {
    mount(run({ updated_at: undefined }));
    await ready();
    expect(screen.queryByText(/updated/i)).toBeNull();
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

  it('still calls a tailored one tailored', async () => {
    mount(run({ status: 'done' }));
    expect(
      await screen.findByRole('heading', { name: 'Tailored resume' }),
    ).toBeTruthy();
  });

  it('badges no finished document as "Generated"', async () => {
    /*
     * A finished resume reports no state at all now. It is on screen, which is
     * the only evidence anyone needed — and "Generated" was the product taking
     * credit on the page a candidate is about to send an employer from.
     *
     * An UNFINISHED run still says where it is, because that is a fact the
     * candidate can act on; it says it in the words the library card uses
     * rather than printing `run.status` raw.
     */
    mount(run({ status: 'done' }));
    await screen.findByRole('heading', { name: 'Tailored resume' });
    expect(screen.queryByText('Generated')).toBeNull();
  });

  it('says what an unfinished run is waiting for, in the candidate’s words', async () => {
    mount(run({ status: 'awaiting_answers', result: undefined }));
    expect(await screen.findByText('Needs answers')).toBeTruthy();
    expect(screen.queryByText('awaiting_answers')).toBeNull();
  });

  it('shows no account of tailoring, because there was none', async () => {
    /*
     * The column is titled "How this resume was tailored", and for a document
     * nobody tailored that question has no answer rather than an empty one. The
     * score card drew a blank tile and the improvements card drew nothing at
     * all — a panel that reports on work is absent when there was no work.
     */
    mount(run({ origin: 'scratch', status: 'done' }));
    await screen.findByRole('heading', { name: 'Resume' });
    expect(
      screen.queryByRole('region', {
        name: /how this resume was tailored/i,
      }),
    ).toBeNull();
  });

  it('reserves no room for the column it does not have', async () => {
    /*
     * The page reserves the pinned column's width with `padding-inline-end`.
     * Keeping that with no column leaves a panel's worth of blank gutter and
     * pushes the document off centre — the same defect as a column nothing
     * accounts for, mirrored.
     */
    const { container } = mount(run({ origin: 'scratch', status: 'done' }));
    await screen.findByRole('heading', { name: 'Resume' });
    expect(container.querySelector('.preview--solo')).toBeTruthy();
  });

  it('keeps the column for a tailored document', async () => {
    const { container } = mount(run({ status: 'done' }));
    await screen.findByRole('heading', { name: 'Tailored resume' });
    expect(container.querySelector('.preview--solo')).toBeNull();
    expect(
      screen.getByRole('region', { name: /how this resume was tailored/i }),
    ).toBeTruthy();
  });

  it('reads an absent origin as tailored', async () => {
    /*
     * Every document was tailored before the blank page existed, so a stored
     * run from before this field — and a client talking to a server that does
     * not send it — must keep its old name rather than being demoted.
     */
    mount(run({ origin: undefined, status: 'done' }));
    expect(
      await screen.findByRole('heading', { name: 'Tailored resume' }),
    ).toBeTruthy();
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

  it('offers nothing when every gap has already been answered', async () => {
    /*
     * They told us what they had and the writer judged it insufficient to
     * ground a claim. Asking again is how a resume gets talked into a claim
     * rather than grounded in one — and it is what bounds the loop.
     */
    mount(withGaps());
    await ready();

    expect(screen.getByText('Terraform in production')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /tell us where/i })).toBeNull();
  });

  it('shows the gaps even when the writer changed nothing', async () => {
    /*
     * The defect this locks out: the gap list lived inside a card gated on
     * `changes.length`, so a run that changed nothing and reported three
     * unevidenced requirements displayed neither — while the stats above it
     * counted "3". The candidate whose resume needed the most explanation was
     * the one shown none of it.
     */
    mount(withGaps());
    await ready();

    expect(screen.getByText('Terraform in production')).toBeTruthy();
    expect(screen.getByText('What’s missing')).toBeTruthy();
  });

  it('does not push the candidate to fill a gap they do not have', async () => {
    /* Prose with a link, not a primary button: some of these they genuinely do
       not have, and a loud CTA under them invites invention. */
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

    expect(screen.getByText(/you may simply not have/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /tell us where/i })).toBeNull();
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
  const address = () => screen.getByTestId('address').textContent ?? '';

  const openControl = () => screen.getByRole('button', { name: 'Job posting' });

  it('offers the posting on a tailored resume', async () => {
    mountJob(run({ job: JOB }));
    await ready();
    expect(openControl()).toBeTruthy();
  });

  it('offers it while the interview is still waiting', async () => {
    /*
     * The header offered nothing at all in this state, and it is the state where
     * reading the posting matters most — the candidate is deciding what else to
     * tell us about themselves.
     */
    mountJob(run({ job: JOB, result: undefined, status: 'awaiting_answers' }));
    await ready();
    expect(openControl()).toBeTruthy();
  });

  it('offers the posting before it has been analyzed', async () => {
    /*
     * The gate is ORIGIN, not the parsed job summary. `run.job` was the first
     * one here and was subtly wrong: it needs the posting to have been
     * analyzed, so a run still in `analyzing` hid the one thing it had to show
     * — and the library menu links to `?job` for any tailored run, so the two
     * surfaces would have disagreed about whether there was a posting at all.
     */
    mountJob(run({ job: undefined, result: undefined, status: 'analyzing' }));
    await screen.findByRole('heading', { name: 'Tailored resume' });
    expect(openControl()).toBeTruthy();
  });

  it('offers nothing for a document started from a blank page', async () => {
    // Absent, not disabled: there is no posting, so there is nothing to open.
    mountJob(run({ job: undefined, origin: 'scratch' }));
    // A document from a blank page is titled `Resume`, not `Tailored resume`.
    await screen.findByRole('heading', { name: 'Resume' });
    expect(screen.queryByRole('button', { name: 'Job posting' })).toBeNull();
  });

  it('does not fetch the posting until it is opened', async () => {
    // The whole reason it is not a field on `getRun`.
    const { calls } = mountJob(run({ job: JOB }));
    await ready();
    expect(calls).toEqual([]);
    fireEvent.click(openControl());
    await waitFor(() => expect(calls).toEqual(['r1']));
  });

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
    expect(kubernetes.className).toContain('posting__mark--evidenced');
    expect(terraform.className).toContain('posting__mark--gap');
  });

  it('explains the marks in words, not in colour alone', async () => {
    mountJob(run({ job: JOB }));
    await ready();
    fireEvent.click(openControl());
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText(/your resume shows this/i),
    ).toBeTruthy();
    expect(within(dialog).getByText(/not in your resume yet/i)).toBeTruthy();
  });

  it('opens straight from the address', async () => {
    // What the URL buys: a linkable view, and a Back that closes it.
    mountJob(run({ job: JOB }), { entry: '/resumes/r1?job' });
    await ready();
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('puts the posting in the address, and takes it back out', async () => {
    mountJob(run({ job: JOB }));
    await ready();
    expect(address()).toBe('');

    fireEvent.click(openControl());
    await screen.findByRole('dialog');
    expect(address()).toContain('job');

    // ESC is the dialog's own close, and it must leave the address clean —
    // otherwise Back would reopen a posting the candidate just dismissed.
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(address()).not.toContain('job');
  });

  it('leaves anything else in the address alone', async () => {
    mountJob(run({ job: JOB }), { entry: '/resumes/r1?template=cobalt' });
    await ready();
    fireEvent.click(openControl());
    await screen.findByRole('dialog');
    expect(address()).toContain('template=cobalt');

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(address()).toContain('template=cobalt');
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

  it('announces the offer on arrival from an interview, and lets it go', async () => {
    mountWith(vi.fn());
    await ready();
    expect(screen.queryByText('Keep this experience')).toBeNull();

    cleanup();
    const addSource = vi.fn();
    mountWith(addSource, { justTailored: true });
    await ready();
    expect(screen.getByText('Keep this experience')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(screen.queryByText('Keep this experience')).toBeNull();
    expect(addSource).not.toHaveBeenCalled();
  });

  it('sends the run and hands off to the merge review', async () => {
    const addSource = vi.fn(async () => proposed);
    mountWith(addSource);
    await ready();

    fireEvent.click(screen.getByRole('button', { name: /add to profile/i }));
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

  it('makes the profile out of this resume when there is none yet', async () => {
    const created = {
      ok: true,
      created: { owner_id: 'u1', version: 1 },
    } as unknown as AddSourceResult;
    mountWith(async () => created, { justTailored: true });
    await ready();

    fireEvent.click(
      screen.getByRole('button', { name: /add to career profile/i }),
    );
    expect(
      await screen.findByText(/your career profile is ready/i),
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
      await screen.findByText(/used this month’s allowance/i),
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
      await screen.findByText(/nothing on your career profile has changed/i),
    ).toBeTruthy();
  });

  it('is not offered on a resume started from a blank page', async () => {
    mountWith(vi.fn(), {
      justTailored: true,
      view: run({ origin: 'scratch' }),
    });
    await waitFor(() => screen.getByRole('link', { name: 'Edit' }));
    expect(
      screen.queryByRole('button', { name: /add to profile/i }),
    ).toBeNull();
  });
});

describe('the match', () => {
  it('leads with the tailored score and shows what it gained', async () => {
    mount(run());
    await ready();
    expect(
      screen.getByRole('img', { name: /tailored match score: 72%/i }),
    ).toBeTruthy();
    const movement = screen.getByText('54%').closest('p');
    expect(movement?.textContent).toContain('72%');
    expect(movement?.textContent).toContain('+18 points');
  });
});
