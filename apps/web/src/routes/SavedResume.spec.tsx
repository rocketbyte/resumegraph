import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { RunView } from '@cvgs/core';
import { cheapestPlanGranting } from '@cvgs/core';
import type { AccountClient, ResumeClient } from '../api.js';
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

describe('what the résumé was tailored for', () => {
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

  it('offers the editor for a résumé, and not for a run without one', async () => {
    mount(run());
    await ready();
    expect(screen.getByRole('link', { name: /edit resume/i })).toBeTruthy();
  });

  it('states the status and offers no editor when nothing was produced', async () => {
    // Absent, not disabled: there is nothing to edit, so there is no control
    // to disable.
    mount(run({ result: undefined, status: 'failed' }));
    await ready();
    expect(screen.queryByRole('link', { name: /edit resume/i })).toBeNull();
    // The status pill and the explanatory sentence both say it, deliberately.
    expect(screen.getAllByText('failed').length).toBeGreaterThan(0);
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
   * keywords against the résumé to derive one gives "Go" matching "Google" on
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

  it('offers neither for a run that produced no résumé', async () => {
    mount(run({ result: undefined, status: 'failed' }), 'starter');
    await ready();
    expect(screen.queryByRole('button', { name: /export/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /edit resume/i })).toBeNull();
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
   * beats printing "updated Invalid Date" next to a résumé.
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

  it('leaves a tailored one exactly as it was', async () => {
    mount(run({ status: 'done' }));
    expect(
      await screen.findByRole('heading', { name: 'Tailored resume' }),
    ).toBeTruthy();
    expect(screen.getByText('Generated')).toBeTruthy();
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
