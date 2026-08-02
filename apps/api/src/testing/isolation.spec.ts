import { describe, expect, it } from 'vitest';
import { buildDeps } from '../composition.js';

/**
 * The suite may not reach Firebase.
 *
 * `buildDeps` falls back to real Firestore adapters for every store a spec does
 * not override. That is invisible on a developer machine with
 * `gcloud auth application-default login`, because the call succeeds — against
 * the real project — so the suite was reading and writing production data while
 * reporting green. On CI, where there are no credentials, the same specs 500 or
 * time out.
 *
 * `cebdd91` fixed one instance of this by overriding a single store in a single
 * spec; the bug came straight back in `profile-sources.spec.ts`, because the
 * next spec had no reason to know the rule existed. So the guarantee now lives
 * in `vitest.config.mts` as `CVGS_STORE=memory`, and this is what fails when
 * someone removes it.
 */
describe('test isolation', () => {
  it('runs the suite on in-process stores', () => {
    expect(process.env['CVGS_STORE']).toBe('memory');
  });

  it('gives an un-overridden store no way to reach the network', async () => {
    /*
     * The behavioural half: a default-built store has to answer from memory. A
     * Firestore adapter without credentials neither returns null promptly nor
     * returns at all, so this fails loudly rather than by timeout.
     */
    const deps = buildDeps();
    const started = Date.now();

    await expect(deps.careerProfileStore.get('nobody')).resolves.toBeNull();
    await expect(deps.pendingMergeStore.get('nothing', 'nobody')).resolves.toBe(
      null,
    );

    expect(Date.now() - started).toBeLessThan(1000);
  });
});
