import { describe, expect, it, vi } from 'vitest';
import {
  PLANS,
  shownResume,
  type LlmPort,
  type ResumeLanguages,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryResumeVersionStore } from '../dev/memory.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import { sampleTailored } from '../testing/fake-llm.js';

/**
 * A model that translates whatever it is sent by prefixing the target, and
 * remembers every batch — so a test can see exactly which strings were paid for.
 */
function translatingLlm(detected = 'en') {
  const batches: string[][] = [];
  const llm: LlmPort = {
    async structured(schema, messages) {
      const user = messages.at(-1)?.content ?? '';
      const target = /\(([a-z]{2})\)/.exec(user)?.[1] ?? '??';
      const texts = JSON.parse(user.slice(user.indexOf('['))) as string[];
      batches.push(texts);
      return {
        value: schema.parse({
          source_language: detected,
          translations: texts.map((t) => `${target.toUpperCase()}:${t}`),
        }),
        usage: { inputTokens: 10, outputTokens: 10 },
      };
    },
  };
  return { llm, batches };
}

async function setup() {
  const { llm, batches } = translatingLlm();
  const runStore = createInMemoryRunStore();
  const resumeVersionStore = createInMemoryResumeVersionStore();
  const metering = createTestMetering();
  const app = createApp(
    buildDeps({
      llm,
      runStore,
      resumeVersionStore,
      meter: metering.meter,
      usageView: metering.usageView,
      owner: () => 'owner-1',
    }),
  );
  const run = await runStore.create({
    owner_id: 'owner-1',
    resume_text: 'x',
    job_text: 'y',
  });
  await runStore.update(run.run_id, 'owner-1', {
    status: 'done',
    result: sampleTailored,
  });
  const switchTo = async (language: string) =>
    app.request(`/runs/${run.run_id}/language`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ language }),
    });
  const shown = async () => {
    const r = await runStore.get(run.run_id, 'owner-1');
    return shownResume(r!.result!, r!.presentation);
  };
  return {
    app,
    runStore,
    resumeVersionStore,
    metering,
    batches,
    runId: run.run_id,
    switchTo,
    shown,
  };
}

describe('switching a resume’s language', () => {
  it('translates the text into the main resume, and never sends a fact', async () => {
    const t = await setup();

    const res = await t.switchTo('es');

    expect(res.status).toBe(200);
    const shown = await t.shown();
    expect(shown.summary).toBe('ES:Site Reliability Engineer');
    expect(shown.experience[0]?.bullets[0]).toBe(
      'ES:Operated production Kubernetes clusters',
    );
    // Facts are untouched, and were never sent.
    expect(shown.name).toBe('Ada Lovelace');
    expect(shown.experience[0]?.company).toBe('Acme');
    const sent = t.batches.flat();
    for (const fact of ['Ada Lovelace', 'ada@example.com', 'Acme', '2020-01']) {
      expect(sent).not.toContain(fact);
    }
    const states = (await res.json()) as ResumeLanguages;
    expect(states.current).toBe('es');
    expect(states.versions).toContainEqual({ language: 'en', state: 'saved' });
    expect((await t.metering.usageView('owner-1')).translations_used).toBe(1);
  });

  it('switches back to a saved language for free, exactly as it was', async () => {
    const t = await setup();
    const original = await t.shown();
    await t.switchTo('es');

    await t.switchTo('en');
    await t.switchTo('es');

    expect(t.batches).toHaveLength(1);
    expect((await t.metering.usageView('owner-1')).translations_used).toBe(1);
    await t.switchTo('en');
    expect(await t.shown()).toEqual(original);
  });

  it('translates the account of the tailoring with it, in the same call', async () => {
    const t = await setup();

    await t.switchTo('es');

    const run = await t.runStore.get(t.runId, 'owner-1');
    expect(run?.result?.changes).toEqual(['ES:surfaced Kubernetes keyword']);
    expect(run?.result?.still_missing).toEqual(['ES:terraform']);
    expect((await t.shown()).experience[0]?.end).toBe('Actualidad');
    expect(t.batches).toHaveLength(1);

    await t.switchTo('en');
    const back = await t.runStore.get(t.runId, 'owner-1');
    expect(back?.result?.changes).toEqual(['surfaced Kubernetes keyword']);
    expect((await t.shown()).experience[0]?.end).toBe('Present');
    expect(t.batches).toHaveLength(1);
  });

  it('outdates the other languages after an edit, and sends only what changed', async () => {
    const t = await setup();
    await t.switchTo('es');
    // The owner edits one bullet of the Spanish resume.
    const run = await t.runStore.get(t.runId, 'owner-1');
    await t.runStore.update(t.runId, 'owner-1', {
      presentation: {
        ...run!.presentation!,
        edits: [
          ...run!.presentation!.edits,
          {
            kind: 'set',
            path: 'experience.0.bullets.0',
            value: 'Dirigí clústeres de Kubernetes',
          },
        ],
      },
    });

    const states = (await (
      await t.app.request(`/runs/${t.runId}/languages`)
    ).json()) as ResumeLanguages;
    expect(states.versions).toContainEqual({
      language: 'en',
      state: 'outdated',
    });

    await t.switchTo('en');

    expect(t.batches).toHaveLength(2);
    expect(t.batches[1]).toEqual(['Dirigí clústeres de Kubernetes']);
    const shown = await t.shown();
    expect(shown.experience[0]?.bullets[0]).toBe(
      'EN:Dirigí clústeres de Kubernetes',
    );
    // Everything else came back from memory, as it was.
    expect(shown.summary).toBe('Site Reliability Engineer');
  });

  it('translates the section names for a language the templates cannot print', async () => {
    const t = await setup();
    await t.switchTo('fr');

    const run = await t.runStore.get(t.runId, 'owner-1');
    expect(run?.presentation?.language).toBe('en');
    expect((await t.shown()).section_headings['experience']).toBe(
      'FR:Experience',
    );
  });

  it('refuses a new translation once the allowance is spent, but still switches to a saved one', async () => {
    const t = await setup();
    await t.switchTo('es');
    for (let i = 1; i < PLANS.free.translations; i++) {
      await t.metering.meter.reserve('owner-1', 'translation');
    }

    const refused = await t.switchTo('de');
    expect(refused.status).toBe(402);
    expect(await refused.json()).toEqual({
      error: 'quota_exceeded',
      allowance: 'translations',
    });
    expect((await t.switchTo('en')).status).toBe(200);
  });

  it('limits the translations a model makes in a day, and never a saved one', async () => {
    vi.stubEnv('CVGS_LIMIT_TRANSLATE_PER_DAY', '1');
    const t = await setup();
    expect((await t.switchTo('es')).status).toBe(200);
    // Back and forth between saved languages is not counted.
    expect((await t.switchTo('en')).status).toBe(200);
    expect((await t.switchTo('es')).status).toBe(200);

    const refused = await t.switchTo('de');
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBeTruthy();
    expect((await t.metering.counters.read('owner-1')).grant_translations).toBe(
      1,
    );
    vi.unstubAllEnvs();
  });

  it('deletes every language with the resume', async () => {
    const t = await setup();
    await t.switchTo('es');
    expect(t.resumeVersionStore.all()).toHaveLength(2);

    await t.app.request(`/runs/${t.runId}`, { method: 'DELETE' });

    expect(t.resumeVersionStore.all()).toHaveLength(0);
  });
});

describe('what storage accepts', () => {
  it('refuses a version Firestore could not store, as Firestore would', async () => {
    const store = createInMemoryResumeVersionStore();
    const version = {
      run_id: 'r1',
      owner_id: 'owner-1',
      language: 'es' as const,
      resume: shownResume(sampleTailored),
      content_hash: 'h',
      lineage: 'g',
      updated_at: 'now',
      // The shape that failed every save in production: pairs as arrays.
      memory: { from: 'en', pairs: [['Hello', 'Hola']] },
    };
    await expect(
      store.put(version as unknown as Parameters<typeof store.put>[0]),
    ).rejects.toThrow(/array inside an array/);
  });
});
