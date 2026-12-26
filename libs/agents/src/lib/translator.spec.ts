import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { LlmMessage, LlmPort } from '@resumegraph/core';
import { makeResumeTranslator } from './translator.js';

/** Replies from a script, and records the schema and messages of each call. */
function scripted(replies: unknown[]) {
  const calls: { schema: unknown; messages: LlmMessage[] }[] = [];
  const llm: LlmPort = {
    async structured(schema, messages) {
      calls.push({
        schema: z.toJSONSchema(schema),
        messages: [...messages],
      });
      return {
        value: schema.parse(replies.shift()),
        usage: { inputTokens: 1, outputTokens: 1 },
      };
    },
  };
  return { llm, calls };
}

describe('resume_translator', () => {
  it('returns one translation per string, and says what language it read', async () => {
    const { llm } = scripted([
      { source_language: 'en', translations: ['Hola', 'Adiós'] },
    ]);
    const out = await makeResumeTranslator({ llm })({
      texts: ['Hello', 'Goodbye'],
      target: 'es',
    });
    expect(out.translations).toEqual(['Hola', 'Adiós']);
    expect(out.sourceLanguage).toBe('en');
  });

  it('asks again when the count is wrong, rather than shifting the list', async () => {
    const { llm, calls } = scripted([
      { source_language: 'en', translations: ['Hola'] },
      { source_language: 'en', translations: ['Hola', 'Adiós'] },
    ]);
    const out = await makeResumeTranslator({ llm })({
      texts: ['Hello', 'Goodbye'],
      target: 'es',
    });
    expect(out.translations).toEqual(['Hola', 'Adiós']);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.messages.at(-1)?.content).toMatch(/exactly 2/);
  });

  it('asks for the same shape whatever the amount of text', async () => {
    // A schema that names the count is a new one for every resume, and the
    // provider prepares and caches each one separately.
    const { llm, calls } = scripted([
      { source_language: 'en', translations: ['Hola'] },
      { source_language: 'en', translations: ['Hola', 'Adiós'] },
    ]);
    const translate = makeResumeTranslator({ llm });
    await translate({ texts: ['Hello'], target: 'es' });
    await translate({ texts: ['Hello', 'Goodbye'], target: 'es' });
    expect(calls[1]?.schema).toEqual(calls[0]?.schema);
  });

  it('makes no call for nothing to translate', async () => {
    const { llm, calls } = scripted([]);
    const out = await makeResumeTranslator({ llm })({
      texts: [],
      target: 'fr',
    });
    expect(out.translations).toEqual([]);
    expect(calls).toHaveLength(0);
  });
});
