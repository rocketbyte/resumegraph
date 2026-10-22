import { describe, expect, it } from 'vitest';
import type { LlmMessage, LlmPort } from '@resumegraph/core';
import { makeResumeTranslator } from './translator.js';

const routing = {
  writerModel: 'w',
  analystModel: 'a',
  extractorModel: 'extractor-x',
};

/** Replies from a script, and records the model and messages of each call. */
function scripted(replies: unknown[]) {
  const calls: { model: string; messages: LlmMessage[] }[] = [];
  const llm: LlmPort = {
    async structured(schema, messages, opts) {
      calls.push({ model: opts.model, messages: [...messages] });
      return {
        value: schema.parse(replies.shift()),
        usage: { inputTokens: 1, outputTokens: 1 },
      };
    },
  };
  return { llm, calls };
}

describe('resume_translator', () => {
  it('returns one translation per string, on the extractor tier by default', async () => {
    const { llm, calls } = scripted([
      { source_language: 'en', translations: ['Hola', 'Adiós'] },
    ]);
    const out = await makeResumeTranslator({ llm, routing })({
      texts: ['Hello', 'Goodbye'],
      target: 'es',
    });
    expect(out.translations).toEqual(['Hola', 'Adiós']);
    expect(out.sourceLanguage).toBe('en');
    expect(calls[0]?.model).toBe('extractor-x');
  });

  it('asks again when the count is wrong, rather than shifting the list', async () => {
    const { llm, calls } = scripted([
      { source_language: 'en', translations: ['Hola'] },
      { source_language: 'en', translations: ['Hola', 'Adiós'] },
    ]);
    const out = await makeResumeTranslator({ llm, routing })({
      texts: ['Hello', 'Goodbye'],
      target: 'es',
    });
    expect(out.translations).toEqual(['Hola', 'Adiós']);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.messages.at(-1)?.content).toMatch(/exactly 2/);
  });

  it('makes no call for nothing to translate', async () => {
    const { llm, calls } = scripted([]);
    const out = await makeResumeTranslator({ llm, routing })({
      texts: [],
      target: 'fr',
    });
    expect(out.translations).toEqual([]);
    expect(calls).toHaveLength(0);
  });
});
