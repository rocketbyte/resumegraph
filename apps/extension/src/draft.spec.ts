import { describe, expect, it } from 'vitest';
import type { ApplicationSummary } from '@resumegraph/core';
import { cleanUrl, draftFrom, trackedAs } from './draft';

describe('recognising a posting already tracked', () => {
  it('ignores the fragment and how the candidate arrived', () => {
    expect(
      cleanUrl(
        'https://www.linkedin.com/jobs/view/123/?trk=public&refId=abc&utm_source=x#top',
      ),
    ).toBe('https://www.linkedin.com/jobs/view/123');
  });

  it('keeps what tells two jobs apart', () => {
    expect(cleanUrl('https://www.indeed.com/viewjob?jk=1&from=serp')).not.toBe(
      cleanUrl('https://www.indeed.com/viewjob?jk=2&from=serp'),
    );
  });

  it('finds the application saved from the same posting', () => {
    const saved = {
      id: 'a1',
      posting_url: 'https://jobs.example.com/roles/42',
    } as ApplicationSummary;
    expect(
      trackedAs('https://jobs.example.com/roles/42/?utm_campaign=mail', [
        saved,
      ]),
    ).toBe(saved);
    expect(
      trackedAs('https://jobs.example.com/roles/43', [saved]),
    ).toBeUndefined();
  });
});

describe('the draft a page starts', () => {
  it('guesses the role and company from the page title when no posting is published', () => {
    const draft = draftFrom({
      url: 'https://careers.acme.com/jobs/7',
      pageTitle: 'Controller – Aster & Vale | Careers',
    });
    expect(draft).toMatchObject({
      title: 'Controller',
      company: 'Aster & Vale',
      source: 'company_site',
      posting_url: 'https://careers.acme.com/jobs/7',
    });
    expect(
      draftFrom({
        url: 'https://www.getonbrd.com/jobs/qa',
        pageTitle:
          'QA Automation Engineer at ARKHO - Remote (work from home) | Get on Board',
      }),
    ).toMatchObject({ title: 'QA Automation Engineer', company: 'ARKHO' });
  });
});
