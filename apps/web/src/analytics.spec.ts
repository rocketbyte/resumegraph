import { describe, expect, it } from 'vitest';
import { cleanUrl } from './analytics';

describe('cleanUrl', () => {
  it('replaces document ids and drops everything but campaign tags', () => {
    expect(
      cleanUrl(
        '/resumes/9f3c2a1b7d4e5f60a1b2/editor?template=harvard&from=hero',
      ),
    ).toBe('/resumes/:id/editor?from=hero');
    expect(cleanUrl('/checkout?plan=pro&token=EC-8XY12345ABCDEFG')).toBe(
      '/checkout',
    );
    expect(
      cleanUrl('https://resumegraph.io/es?utm_source=instagram&lang=es'),
    ).toBe('https://resumegraph.io/es?utm_source=instagram');
  });

  it('leaves ordinary words in the path alone', () => {
    expect(cleanUrl('/cover-letters/new')).toBe('/cover-letters/new');
  });
});
