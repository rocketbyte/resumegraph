import { describe, expect, it } from 'vitest';
import type { ResumeObject } from '@resumegraph/core';
import { aiStep } from './ai-steps.js';
import { FakeLlm } from './testing/fake-llm.js';
import {
  InvalidMergePlanError,
  makeProfileMerger,
  makeProfileStructurer,
  profileMergerMessages,
} from './profile.js';
import type { PipelineDeps } from './state.js';

const deps = (llm: FakeLlm): PipelineDeps => ({ llm });

function resume(over: Partial<ResumeObject> = {}): ResumeObject {
  return {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [],
    custom_sections: [],
    achievements: [],
    courses: [],
    passions: [],
    languages: [],
    section_headings: {},
    summary: 'Operated resilient infrastructure.',
    skills: [],
    experience: [],
    education: [],
    certifications: [],
    ...over,
  };
}

const role = (over = {}) => ({
  company: 'Acme Inc.',
  title: 'SRE',
  start: '2020-01',
  end: '2023-06',
  bullets: ['Cut p99 latency 40%'],
  tech: [],
  ...over,
});

describe('profile_structurer', () => {
  it('is instructed to transcribe, not improve', () => {
    const { system } = aiStep('profile_structurer');
    // The GUIDE is a rulebook about how a TAILORED resume should read. Injecting
    // it here would be an instruction to improve the text, which is an
    // instruction to write.
    expect(system).toMatch(/TRANSCRIPTION task/);
    expect(system).toMatch(/Do NOT rewrite/);
    expect(system).not.toMatch(/quantif/i);
  });

  it('reports counts on its span and never resume content', async () => {
    const recorded: Record<string, unknown>[] = [];
    const llm = new FakeLlm([{ value: resume({ experience: [role()] }) }]);
    await makeProfileStructurer({
      ...deps(llm),
      tracer: {
        span: async (_name, _attrs, work) =>
          work({ setAttributes: (a) => recorded.push(a) }),
      },
    })('...');
    const attrs = Object.assign({}, ...recorded);
    expect(attrs['cvgs.entries']).toBe(1);
    expect(JSON.stringify(attrs)).not.toContain('Acme');
    expect(JSON.stringify(attrs)).not.toContain('latency');
  });
});

describe('profile_merger', () => {
  it('calls no model when the rules settle everything', async () => {
    // The cheapest call is the one not made — #11's lesson, applied before the
    // fact rather than after a 7x overrun.
    const existing = resume({ experience: [role()] });
    const llm = new FakeLlm([]);
    const result = await makeProfileMerger(deps(llm))({
      existing,
      incoming: existing,
    });
    expect(llm.calls).toHaveLength(0);
    expect(result.usage).toBeUndefined();
    expect(result.plan.entries).toEqual([
      { incoming: 'experience.0', same_as: 'experience.0' },
    ]);
  });

  it('calls no model when the record is empty', async () => {
    const llm = new FakeLlm([]);
    const result = await makeProfileMerger(deps(llm))({
      existing: resume(),
      incoming: resume({ experience: [role()] }),
    });
    expect(llm.calls).toHaveLength(0);
    expect(result.plan.entries).toEqual([{ incoming: 'experience.0' }]);
  });

  it('asks the model only about what the rules could not settle', async () => {
    const existing = resume({ experience: [role({ title: 'SRE' })] });
    const incoming = resume({
      experience: [
        role({ title: 'Senior Site Reliability Engineer' }),
        role({ company: 'Globex' }),
      ],
    });
    const llm = new FakeLlm([
      {
        value: {
          entries: [{ incoming: 'experience.0', same_as: 'experience.0' }],
          bullets: [],
        },
      },
    ]);
    await makeProfileMerger(deps(llm))({ existing, incoming });

    const sent = llm.calls[0].messages.map((m) => m.content).join('\n');
    // Globex was decided by the rules — it is not in the question.
    expect(sent).toMatch(/DECIDE ONLY THESE INCOMING ENTRIES: experience\.0$/m);
  });

  it('rejects a plan naming an identifier that was not in its input', async () => {
    // The guarantee. A hallucinated identifier does not survive validation, so
    // the merge cannot introduce a role neither source describes.
    const existing = resume({ experience: [role({ title: 'SRE' })] });
    const incoming = resume({
      experience: [role({ title: 'Senior Site Reliability Engineer' })],
    });
    const llm = new FakeLlm([
      {
        value: {
          entries: [{ incoming: 'experience.0', same_as: 'experience.9' }],
          bullets: [],
        },
      },
    ]);
    await expect(
      makeProfileMerger(deps(llm))({ existing, incoming }),
    ).rejects.toBeInstanceOf(InvalidMergePlanError);
  });

  it('does not let the model overturn a decision the rules made', async () => {
    const existing = resume({
      experience: [role(), role({ company: 'Globex', title: 'Dev' })],
    });
    const incoming = resume({
      experience: [
        role({ company: 'Globex', title: 'Developer' }), // residue
        role(), // settled by the rules
      ],
    });
    const llm = new FakeLlm([
      {
        value: {
          entries: [
            { incoming: 'experience.0', same_as: 'experience.1' },
            // The model also opines on the entry the rules already settled.
            { incoming: 'experience.1' },
          ],
          bullets: [],
        },
      },
    ]);
    const { plan } = await makeProfileMerger(deps(llm))({ existing, incoming });
    // The rules matched incoming.1 to existing.0; that stands.
    expect(plan.entries).toContainEqual({
      incoming: 'experience.1',
      same_as: 'experience.0',
    });
    expect(plan.entries).not.toContainEqual({ incoming: 'experience.1' });
  });

  it('sends only what a matching decision turns on', async () => {
    // Contact details, links and education are not part of the question. Sending
    // them would be tokens spent to no purpose — and PII sent for no reason.
    const messages = profileMergerMessages(
      resume({ experience: [role()], education: [{ school: 'UCL' }] }),
      resume({ experience: [role({ company: 'Globex' })] }),
      ['experience.0'],
    );
    const sent = messages.map((m) => m.content).join('\n');
    expect(sent).not.toContain('ada@example.com');
    expect(sent).not.toContain('UCL');
    expect(sent).toContain('experience.0');
  });
});
