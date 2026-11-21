/**
 * Make one-use coupons, each giving one account Pro for free, forever (#164).
 *
 * The only way a coupon is made: no route creates one, and the collection is
 * closed to clients. Codes are printed once and stored as hashes, so keep the
 * output; a lost code cannot be read back.
 *
 *   pnpm nx run api:create-coupons [-- --count 10]
 *
 * Writes where the Admin SDK points: the emulator when FIRESTORE_EMULATOR_HOST
 * is set, otherwise the project of the active credentials.
 */
import { randomBytes } from 'node:crypto';
import {
  COUPON,
  formatCouponCode,
  generateCouponCode,
} from '@resumegraph/core';
import { createFirestoreCouponStore } from '../adapters/firestore-coupon-store.js';
import { getFirebaseApp } from '../firebase.js';

const MAX_COUNT = 100;
const ATTEMPTS = 5;

const args = process.argv.slice(2);
const countArg = args.includes('--count')
  ? args[args.indexOf('--count') + 1]
  : '1';
const count = Number(countArg);

async function main(): Promise<void> {
  if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
    console.error(`--count must be a whole number from 1 to ${MAX_COUNT}.`);
    process.exitCode = 1;
    return;
  }
  const emulator = process.env['FIRESTORE_EMULATOR_HOST'];
  const project =
    getFirebaseApp().options.projectId ??
    process.env['GOOGLE_CLOUD_PROJECT'] ??
    process.env['GCLOUD_PROJECT'] ??
    'from the active credentials';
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

main().catch((err) => {
  console.error('[create-coupons] failed:', err);
  process.exitCode = 1;
});
