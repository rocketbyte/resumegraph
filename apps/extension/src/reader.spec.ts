import { describe, expect, it } from 'vitest';
import { readPosting } from './reader';

function page(
  head: string,
  title = 'Senior Accountant - Brightline | LinkedIn',
) {
  document.head.innerHTML = head;
  document.title = title;
  return document;
}

const jsonLd = (data: unknown) =>
  `<script type="application/ld+json">${JSON.stringify(data)}</script>`;

describe('reading a job posting from the page', () => {
  it('reads schema.org JobPosting, wherever the site nests it', () => {
    const raw = readPosting(
      page(
        jsonLd({ '@type': 'Organization', name: 'Board' }) +
          jsonLd({
            '@context': 'https://schema.org',
            '@graph': [
              { '@type': 'WebPage' },
              {
                '@type': ['JobPosting'],
                title: 'Senior Accountant',
                hiringOrganization: {
                  '@type': 'Organization',
                  name: 'Brightline Health',
                },
                jobLocation: [
                  {
                    '@type': 'Place',
                    address: {
                      addressLocality: 'Austin',
                      addressRegion: 'TX',
                      addressCountry: { name: 'US' },
                    },
                  },
                ],
                jobLocationType: 'TELECOMMUTE',
                employmentType: ['FULL_TIME'],
                description:
                  '<p>Own the <b>monthly close</b>.</p><ul><li>NetSuite</li><li>GAAP &amp; SOX</li></ul>',
              },
            ],
          }),
      ),
    );
    expect(raw).toMatchObject({
      title: 'Senior Accountant',
      company: 'Brightline Health',
      location: 'Austin, TX, US',
      remote: true,
      employmentType: ['FULL_TIME'],
    });
    expect(raw.description).toBe(
      'Own the monthly close.\n\n• NetSuite\n• GAAP & SOX',
    );
  });

  it('survives a malformed block and a page with no posting', () => {
    const raw = readPosting(
      page('<script type="application/ld+json">{oops</script>'),
    );
    expect(raw.title).toBeUndefined();
    expect(raw.pageTitle).toBe('Senior Accountant - Brightline | LinkedIn');
  });
});
