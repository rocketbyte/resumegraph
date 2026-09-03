/**
 * Seed a finished, exportable résumé into the EMULATOR's Firestore.
 *
 * Exporting needs two things the pipeline would otherwise have to produce: a run
 * with a tailored résumé, and an account whose plan grants `template_export`.
 * Reaching that by hand costs a real model call and a real purchase, which is a
 * slow and expensive way to look at a PDF.
 *
 * Deliberately a COMMAND and deliberately emulator-only — the same reasoning
 * `seed-templates` gives. It refuses to run against a real project, because a
 * script that mints an entitled subscription must never be one keystroke away
 * from doing it in production.
 *
 * For `CVGS_STORE=memory` there is no Firestore to write to; the dev server
 * seeds its own stores instead — see `CVGS_SEED_DEMO` in `main.ts`.
 *
 *   pnpm emulate                       # terminal 1
 *   pnpm nx run api:seed-run           # terminal 2
 */
import { getDb } from '../firebase.js';
import {
  DEFAULT_SEED_OWNER,
  demoRun,
  demoSubscription,
} from './demo-fixture.js';

async function main(): Promise<void> {
  /*
   * The guard, before anything is written. `FIRESTORE_EMULATOR_HOST` is set by
   * the emulator and by nothing else, so its absence means this is pointed at a
   * real project.
   */
  if (!process.env['FIRESTORE_EMULATOR_HOST']) {
    console.error(
      'Refusing to seed: FIRESTORE_EMULATOR_HOST is not set, so this is not ' +
        'the emulator. Start it with `pnpm emulate` first.',
    );
    process.exitCode = 1;
    return;
  }

  const db = getDb();
  const owner = DEFAULT_SEED_OWNER;
  const run = demoRun(owner);

  await db.collection('runs').doc(run.run_id).set(run);
  await db.collection('subscriptions').doc(owner).set(demoSubscription(owner));

  console.info(`+ run      ${run.run_id} (owner ${owner}, status done)`);
  console.info(`+ plan     pro for ${owner} — grants template_export`);
  console.info('');
  console.info(`  Open:    http://localhost:4200/resumes/${run.run_id}/editor`);
  console.info('  Then:    Download → PDF');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
