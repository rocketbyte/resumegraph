import {
  checkoutUrl,
  creditsUrl,
  DEFAULT_APP_URL,
  planUrl,
  resolveAppUrl,
  withAppLocale,
} from './app-url.js';

describe('resolveAppUrl', () => {
  it('uses an explicitly configured URL', () => {
    expect(resolveAppUrl('https://app.example.test')).toBe(
      'https://app.example.test',
    );
  });

  it.each([undefined, '', '   '])(
    'falls back to the app domain for %p',
    (value) => {
      // An unset GitHub Actions variable arrives as '', not undefined — the
      // exact case that shipped a landing page whose every CTA was href="".
      expect(resolveAppUrl(value)).toBe(DEFAULT_APP_URL);
    },
  );
});

describe('planUrl', () => {
  it('addresses the plan and the term the card advertises', () => {
    expect(planUrl('https://app.example.test', 'pro', 'quarterly')).toBe(
      'https://app.example.test/plans?plan=pro&term=quarterly',
    );
  });

  it('omits the term when the plan is not sold by one', () => {
    expect(planUrl('https://app.example.test', 'free')).toBe(
      'https://app.example.test/plans?plan=free',
    );
  });

  it('does not double the separator on a trailing slash', () => {
    expect(planUrl('https://app.example.test/', 'pro')).toBe(
      'https://app.example.test/plans?plan=pro',
    );
  });

  it('encodes the id rather than trusting it into a URL', () => {
    expect(planUrl('https://app.example.test', 'a b&c')).toBe(
      'https://app.example.test/plans?plan=a+b%26c',
    );
  });
});

describe('creditsUrl', () => {
  it('opens the calculator at a quantity, and states no total', () => {
    // A quantity is not an amount. The page prices it; the link never does.
    const url = creditsUrl('https://app.example.test', 10);
    expect(url).toBe('https://app.example.test/plans?credits=10');
    expect(url).not.toMatch(/amount|total|price/);
  });
});

describe('checkoutUrl', () => {
  it('addresses the checkout for one plan and term', () => {
    expect(checkoutUrl('https://app.example.test/', 'pro', 'annual')).toBe(
      'https://app.example.test/checkout?plan=pro&term=annual',
    );
  });
});

describe('withAppLocale', () => {
  const APP = 'https://app.example.test';

  it('tells every link into the app which language the page is in', () => {
    const html = `<a href="${APP}?from=hero">a</a><a href="${APP}/checkout?plan=pro&amp;term=annual">b</a><a href="${APP}">c</a>`;
    expect(withAppLocale(html, APP, 'es')).toBe(
      `<a href="${APP}/?from=hero&amp;lang=es">a</a><a href="${APP}/checkout?plan=pro&amp;term=annual&amp;lang=es">b</a><a href="${APP}/?lang=es">c</a>`,
    );
  });

  it('leaves every other link alone', () => {
    const html = `<a href="/blog">a</a><a href="https://x.com/ResumeGraphio">b</a><a href="${APP}.evil/">c</a><a href="mailto:a@b.c">d</a>`;
    expect(withAppLocale(html, APP, 'en')).toBe(html);
  });
});
