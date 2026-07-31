import { DEFAULT_APP_URL, entryUrl, resolveAppUrl } from './app-url.js';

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

describe('entryUrl', () => {
  it('addresses the plan the card advertises', () => {
    expect(entryUrl('https://app.example.test', 'plan', 'pro')).toBe(
      'https://app.example.test/plans?plan=pro',
    );
    expect(entryUrl('https://app.example.test', 'pack', 'single')).toBe(
      'https://app.example.test/plans?pack=single',
    );
  });

  it('does not double the separator on a trailing slash', () => {
    expect(entryUrl('https://app.example.test/', 'plan', 'starter')).toBe(
      'https://app.example.test/plans?plan=starter',
    );
  });

  it('encodes the id rather than trusting it into a URL', () => {
    expect(entryUrl('https://app.example.test', 'plan', 'a b&c')).toBe(
      'https://app.example.test/plans?plan=a%20b%26c',
    );
  });
});
