import { DEFAULT_APP_URL, resolveAppUrl } from './app-url.js';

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
