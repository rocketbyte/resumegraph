import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
 * The app's security headers (firebase.json, `app` target) against the page
 * they protect. The policy names the inline theme script by hash, so a change
 * to that script without a new hash would be blocked once the policy is
 * enforced — silently, in production. It is recomputed here instead.
 */
/* The repository root: the nearest directory up from here holding firebase.json. */
function repoRoot(): string {
  let dir = process.cwd();
  while (!existsSync(join(dir, 'firebase.json'))) {
    const up = dirname(dir);
    if (up === dir) throw new Error('firebase.json not found');
    dir = up;
  }
  return dir;
}
const root = repoRoot();
const headers = (
  JSON.parse(readFileSync(join(root, 'firebase.json'), 'utf8')) as {
    hosting: {
      target?: string;
      headers: { source: string; headers: { key: string; value: string }[] }[];
    }[];
  }
).hosting
  .find((h) => h.target === 'app')!
  .headers.find((r) => r.source === '**')!.headers;
const header = (key: string) => headers.find((h) => h.key === key)?.value;

describe('the app’s security headers', () => {
  const csp = header('Content-Security-Policy-Report-Only') ?? '';

  it('allows every inline script in index.html by its hash', () => {
    const html = readFileSync(join(root, 'apps/web/index.html'), 'utf8');
    const inline = [
      ...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g),
    ].map((m) => m[1]);
    expect(inline.length).toBeGreaterThan(0);
    for (const body of inline) {
      const hash = createHash('sha256').update(body).digest('base64');
      expect(csp).toContain(`'sha256-${hash}'`);
    }
  });

  it('never allows arbitrary inline or evaluated script', () => {
    const scriptSrc = /script-src ([^;]+)/.exec(csp)?.[1] ?? '';
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");
    expect(csp).toContain("object-src 'none'");
  });

  it('cannot be framed by another site, but can frame its own sign-in helper', () => {
    expect(header('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(csp).toContain("frame-ancestors 'self'");
  });

  it('reports violations while it is report-only', () => {
    expect(csp).toMatch(/report-uri https:\/\/\S+\/security\//);
    expect(header('Reporting-Endpoints')).toContain('csp=');
  });
});
