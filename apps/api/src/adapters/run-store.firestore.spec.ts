import { describe, expect, it } from 'vitest';
import { createFirestoreRunStore } from './firestore-run-store.js';

/*
 * Against the emulator, because the claim's whole point is what two instances
 * do at once, which one process's memory cannot show.
 *
 * Skipped unless it is running: `pnpm nx run api:test-firestore`.
 */
describe.runIf(process.env['FIRESTORE_EMULATOR_HOST'])(
  'what a run gives once, on Firestore',
  () => {
    const owner = 'owner-letter';

    it('gives the letter a credit includes to one of many requests, and can be given back', async () => {
      const store = createFirestoreRunStore();
      const { run_id } = await store.create({
        owner_id: owner,
        resume_text: 'r',
        job_text: 'j',
        funded_by: 'credit',
      });
      const claim = (as = owner) => store.claimIncludedLetter(run_id, as);
      const listed = async () =>
        (await store.listByOwner(owner)).find((r) => r.run_id === run_id)
          ?.letter_included;

      expect(await claim('someone-else')).toBe(false);
      expect(await listed()).toBe(true);
      const claims = await Promise.all(
        Array.from({ length: 5 }, () => claim()),
      );
      expect(claims.filter(Boolean)).toHaveLength(1);
      expect(await listed()).toBeUndefined();

      await store.returnIncludedLetter(run_id, owner);
      expect(await claim()).toBe(true);
      await store.remove(run_id, owner);
    });

    it('has no included letter on a resume no credit paid for', async () => {
      const store = createFirestoreRunStore();
      const { run_id } = await store.create({
        owner_id: owner,
        resume_text: 'r',
        job_text: 'j',
        funded_by: 'allowance',
      });
      expect(await store.claimIncludedLetter(run_id, owner)).toBe(false);
      await store.remove(run_id, owner);
    });

    it('gives the writing the allowance paid for to one of many requests', async () => {
      const store = createFirestoreRunStore();
      const { run_id } = await store.create({
        owner_id: owner,
        resume_text: 'r',
        job_text: 'j',
      });
      expect(await store.claimFirstWriting(run_id, owner)).toBe(false);
      await store.update(run_id, owner, { status: 'awaiting_answers' });
      const claims = await Promise.all(
        Array.from({ length: 5 }, () => store.claimFirstWriting(run_id, owner)),
      );
      expect(claims.filter(Boolean)).toHaveLength(1);
      await store.remove(run_id, owner);
    });
  },
);
