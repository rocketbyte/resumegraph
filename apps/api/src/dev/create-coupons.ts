/**
 * Make one-use coupons, each giving one account Pro for free, forever (#164).
 *
 * The only way a coupon is made: no route creates one, and the collection is
 * closed to clients. Codes are printed once and stored as hashes, so keep the
 * output; a lost code cannot be read back.
 *
 *   pnpm coupons        one code
 *   pnpm coupons 10     ten codes
 *
 * Writes to `.firebaserc`'s `prod` project unless `--project <id>` names
 * another, never to whatever `.env` implies. Needs application-default
 * credentials (`gcloud auth application-default login`).
 */
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { initializeApp } from 'firebase-admin/app';
import {
  COUPON,
  formatCouponCode,
  generateCouponCode,
} from '@resumegraph/core';
import { createFirestoreCouponStore } from '../adapters/firestore-coupon-store.js';

const MAX_COUNT = 100;
const ATTEMPTS = 5;

const args = process.argv.slice(2);
const option = (name: string) =>
  args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const count = Number(
  option('--count') ?? args.find((arg) => /^\d+$/.test(arg)) ?? '1',
);
const project =
  option('--project') ??
  (
    JSON.parse(readFileSync('.firebaserc', 'utf8')) as {
      projects: Record<string, string>;
    }
  ).projects['prod'];

async function main(): Promise<void> {
  if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
    console.error(`The count must be a whole number from 1 to ${MAX_COUNT}.`);
    process.exitCode = 1;
    return;
  }
  const emulator = process.env['FIRESTORE_EMULATOR_HOST'];
  if (!emulator && (!project || project.startsWith('demo-'))) {
    console.error(
      'No project to write to: a demo- project exists only in the emulator.',
    );
    process.exitCode = 1;
    return;
  }
  // Named to the SDK itself, so `.env`'s GOOGLE_CLOUD_PROJECT cannot win.
  if (project) initializeApp({ projectId: project });
  const target = emulator
    ? `the emulator at ${emulator}`
    : `project ${project}`;
  console.info(
    `Making ${count} coupon(s) for ${COUPON.plan}, free forever, in ${target}.\n`,
  );

  const store = createFirestoreCouponStore();
  const created_at = new Date().toISOString();
  for (let made = 0; made < count; made++) {
    for (let attempt = 0; ; attempt++) {
      if (attempt === ATTEMPTS)
        throw new Error('could not allocate a unique coupon code');
      const code = generateCouponCode(randomBytes(COUPON.code_length));
      if (await store.create(code, { created_at })) {
        console.info(formatCouponCode(code));
        break;
      }
    }
  }
  console.info(
    '\nEach code works once. They are not stored readably: keep them now.',
  );
}

main()
  .catch((err) => {
    const noCredentials = /default credentials/i.test(String(err));
    console.error(
      noCredentials
        ? '[create-coupons] no credentials: run `gcloud auth application-default login` first.'
        : '[create-coupons] failed:',
      noCredentials ? '' : err,
    );
    process.exitCode = 1;
  })
  // Every write has settled; the client's own retries would only repeat the error.
  .finally(() => process.exit());
