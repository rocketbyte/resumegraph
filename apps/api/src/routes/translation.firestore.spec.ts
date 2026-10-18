import { describe, expect, it } from 'vitest';
import type { LlmPort, ResumeLanguages } from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createFirestoreRunStore } from '../adapters/firestore-run-store.js';
import { createFirestoreResumeVersionStore } from '../adapters/firestore-resume-version-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import { sampleTailored } from '../testing/fake-llm.js';

const llm: LlmPort = {
  async structured(schema, messages) {
    const user = messages.at(-1)?.content ?? '';
    const target = /\(([a-z]{2})\)/.exec(user)?.[1] ?? '??';
    const texts = JSON.parse(user.slice(user.indexOf('['))) as string[];
    return {
      value: schema.parse({
        source_language: 'en',
        translations: texts.map((t) => `${target.toUpperCase()}:${t}`),
      }),
      usage: { inputTokens: 1, outputTokens: 1 },
    };
  },
};

/*
 * Against the Firestore emulator, because the in-memory stores forgive what
 * Firestore refuses: an array of arrays, and deep-merged updates. Both hid a
 * bug here that only production showed — a switch that translated, then failed
 * to save its version, so every language read as outdated.
 *
 * Skipped unless the emulator is running: `pnpm nx run api:test-firestore`.
 */
describe.runIf(process.env['FIRESTORE_EMULATOR_HOST'])('on Firestore', () => {
  it('en → es → fr → en leaves es and fr saved', async () => {
    const runStore = createFirestoreRunStore();
    const metering = createTestMetering();
    const app = createApp(
      buildDeps({
        llm,
        runStore,
        resumeVersionStore: createFirestoreResumeVersionStore(),
        meter: metering.meter,
        usageView: metering.usageView,
        owner: () => 'owner-emu',
      }),
    );
    const run = await runStore.create({
      owner_id: 'owner-emu',
      resume_text: 'x',
      job_text: 'y',
    });
    await runStore.update(run.run_id, 'owner-emu', {
      status: 'done',
      result: sampleTailored,
      presentation: { template_id: 'harvard', edits: [], updated_at: 'x' },
    });
    const go = (language: string) =>
      app.request(`/runs/${run.run_id}/language`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ language }),
      });
    for (const l of ['es', 'fr', 'en']) expect((await go(l)).status).toBe(200);
    const states = (await (
      await app.request(`/runs/${run.run_id}/languages`)
    ).json()) as ResumeLanguages;
    expect(states.versions).toContainEqual({ language: 'es', state: 'saved' });
    expect(states.versions).toContainEqual({ language: 'fr', state: 'saved' });
  });
});
