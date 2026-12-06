#!/usr/bin/env node
/*
 * Screenshots for the marketing site (`marketing-site-refresh`, #150).
 *
 *   pnpm dev:guest                               in one terminal
 *   node tools/marketing-shots/capture.mjs       in another
 *
 * Runs against the offline stack, so it spends nothing. Applications, rounds
 * and reminders go through the real API; the resume and the assessments are
 * served from `sample.mjs`, because the canned model writes no accountant and
 * the assessment service does not run locally. Everyone in them is invented.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { sample } from './sample.mjs';
import { shotPath } from '../../apps/marketing/src/shots.ts';

const WEB = 'http://localhost:4371';
const API = 'http://localhost:3171';
const AUTH = 'http://127.0.0.1:9099';
const PUBLIC = resolve(import.meta.dirname, '../../apps/marketing/public');
const RAW = resolve(tmpdir(), 'resume-graph-shots');
const ZONE = 'America/New_York';
const RUN_ID = 'sample-run';
const LETTER_ID = 'sample-letter';

const DAY = 86_400_000;
const inDays = (n, hour = 10) => {
  const at = new Date(Date.now() + n * DAY);
  at.setHours(hour, 0, 0, 0);
  return at.toISOString();
};
const dateIn = (n) => inDays(n).slice(0, 10);

async function call(token, method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok)
    throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

/** The tracker's candidate, and the tailored resume's (`sample.mjs`). */
const DANIELA = { email: 'daniela.ortiz@example.com', name: 'Daniela Ortiz' };
const SOFIA = { email: 'sofia.lindqvist@example.com', name: 'Sofia Lindqvist' };

async function account(person) {
  await fetch(`${AUTH}/emulator/v1/projects/demo-cvgs/accounts`, {
    method: 'DELETE',
    headers: { authorization: 'Bearer owner' },
  });
  const { email, name } = person;
  const password = 'sample-only-local';
  const res = await fetch(
    `${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email,
        password,
        displayName: name,
        returnSecureToken: true,
      }),
    },
  );
  const { idToken } = await res.json();
  return { email, password, token: idToken };
}

async function seed(token, data) {
  const ids = {};
  for (const app of data.applications) {
    const { key, ...input } = app;
    const created = await call(token, 'POST', '/applications', input);
    ids[key] = created.id;
  }
  for (const round of data.rounds(inDays)) {
    const { app, ...input } = round;
    await call(token, 'POST', `/applications/${ids[app]}/interviews`, {
      ...input,
      time_zone: ZONE,
    });
  }
  for (const reminder of data.reminders(dateIn)) {
    const { app, ...input } = reminder;
    await call(token, 'POST', '/reminders', {
      ...input,
      application_id: ids[app],
      time_zone: ZONE,
    });
  }
}

/** A signed-in page for `person`, with the sample's model output served. */
async function signedIn(browser, locale, person) {
  const data = sample[locale];
  const user = await account(person);
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    locale: locale === 'es' ? 'es-ES' : 'en-US',
    timezoneId: ZONE,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  await context.addInitScript(() =>
    localStorage.setItem('cvgs.sidebar', 'collapsed'),
  );
  const page = await context.newPage();
  await page.route(`${API}/cover-letters`, (route) =>
    route.fulfill({ json: data.letters }),
  );
  await page.route(`${API}/cover-letters/${LETTER_ID}`, (route) =>
    route.fulfill({ json: data.letter(LETTER_ID, RUN_ID) }),
  );
  await page.route(`${API}/runs/${RUN_ID}`, (route) =>
    route.fulfill({ json: data.run(RUN_ID) }),
  );
  await page.route(`${API}/assessments`, (route) =>
    route.fulfill({ json: data.assessments }),
  );

  await page.goto(`${WEB}/applications`);
  await page.locator('input[type=email]').first().fill(user.email);
  await page.locator('input[type=password]').first().fill(user.password);
  await page.locator('form button[type=submit]').first().click();
  await page.waitForTimeout(2500);

  const shot = async (name) => {
    await page.waitForTimeout(1800);
    await page.evaluate(() => document.activeElement?.blur());
    await page.screenshot({ path: resolve(RAW, `${name}-${locale}.png`) });
  };
  return { context, page, shot, token: user.token };
}

async function shoot(browser, locale) {
  /* Sofia's resume first: each account() starts the emulator empty. */
  const sofia = await signedIn(browser, locale, SOFIA);
  await sofia.page.goto(`${WEB}/resumes/${RUN_ID}`);
  await sofia.shot('resume');
  await sofia.context.close();

  const { context, page, shot, token } = await signedIn(
    browser,
    locale,
    DANIELA,
  );
  await seed(token, sample[locale]);

  await page.goto(`${WEB}/applications`);
  await shot('board');

  await page.locator('button:has(svg.tabler-icon-bell)').first().click();
  await shot('reminders');

  await page.goto(`${WEB}/calendar`);
  await page.waitForTimeout(1500);
  await page
    .locator('button[aria-label="Next"], button[aria-label="Siguiente"]')
    .first()
    .click();
  await shot('calendar');

  await page.goto(`${WEB}/cover-letters?letter=${LETTER_ID}`);
  await shot('letter');

  await page.goto(`${WEB}/assessments`);
  await shot('assessments');
  await context.close();
}

rmSync(RAW, { recursive: true, force: true });
mkdirSync(RAW, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const locales = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['en', 'es'];
for (const locale of locales) {
  await shoot(browser, locale);
}
await browser.close();

/*
 * One width and a quality that keeps interface text sharp, as WebP. Needs
 * `cwebp`. Written under the site's own names: bump a screen's version in
 * `apps/marketing/src/shots.ts` before recapturing it.
 */
for (const locale of locales) {
  for (const name of [
    'board',
    'reminders',
    'calendar',
    'resume',
    'letter',
    'assessments',
  ]) {
    execFileSync('cwebp', [
      '-quiet',
      '-q',
      '74',
      '-m',
      '6',
      '-resize',
      '1600',
      '0',
      resolve(RAW, `${name}-${locale}.png`),
      '-o',
      resolve(PUBLIC, `.${shotPath(name, locale)}`),
    ]);
  }
}
