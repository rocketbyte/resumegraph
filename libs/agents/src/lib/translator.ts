import { z } from 'zod';
import {
  LanguageCodeSchema,
  languageEnglishName,
  type LanguageCode,
  type LlmMessage,
} from '@resumegraph/core';
import { callWithRepair } from './structured.js';
import { nodeSpan, usageAttributes } from './node-span.js';
import type { PipelineDeps } from './state.js';
import type { ProfileUsage } from './profile.js';

/**
 * `resume_translator` (`resume-translation`, #100): a list of strings in, the
 * same list translated out.
 *
 * Deliberately NOT "translate this resume". The caller sends only the text
 * worth translating — never a name, an email, a URL, an employer or a date — as
 * a flat list, and gets back a flat list it writes into the paths it already
 * knows. The model cannot reshape the resume, drop a section or alter a fact,
 * because none of that is in what it sees; and the output is the translations
 * alone, with no JSON keys or echoed structure to pay for.
 *
 * Byte-stable across calls and users, so the adapter's system-block cache
 * breakpoint serves it to everyone.
 */
export const RESUME_TRANSLATOR_SYSTEM =
  'You translate the text of a professional resume. You receive a JSON array ' +
  'of strings and return the same number of strings, each translated, in the ' +
  'same order.\n\n' +
  'Rules:\n' +
  '- Translate meaning faithfully, in the register of a professional resume in ' +
  'the target language: concise, action-led, no first person.\n' +
  '- Keep unchanged: proper nouns, company and product names, technologies, ' +
  'programming languages, tools, certifications that are brand names, ' +
  'acronyms, numbers, percentages, currencies and metrics.\n' +
  '- Add nothing and remove nothing. Do not merge, split or reorder items.\n' +
  '- A string that is already in the target language, or that must stay as ' +
  'it is, is returned unchanged.\n' +
  '- Also report the language the strings are written in, as an ISO 639-1 code.';

/** The provider cannot enforce an array's length, so it is said here and checked in code. */
function outputSchema(count: number) {
  return z.object({
    source_language: z
      .string()
      .describe(
        'ISO 639-1 code of the language the input strings are in, e.g. "en".',
      ),
    translations: z
      .array(z.string())
      .describe(
        `Exactly ${count} strings: the translation of each input string, in the same order.`,
      ),
  });
}

export function resumeTranslatorMessages(
  texts: readonly string[],
  target: LanguageCode,
  source?: LanguageCode,
): LlmMessage[] {
  const from = source ? ` from ${languageEnglishName(source)}` : '';
  return [
    {
      role: 'system',
      content: RESUME_TRANSLATOR_SYSTEM,
      cacheBreakpoint: true,
    },
    {
      role: 'user',
      content:
        `Translate${from} to ${languageEnglishName(target)} ` +
        `(${target}). ${texts.length} strings:\n${JSON.stringify(texts)}`,
    },
  ];
}

export interface TranslateInput {
  texts: readonly string[];
  target: LanguageCode;
  /** Known when the resume's language is on record; detected otherwise. */
  source?: LanguageCode;
}

export interface TranslateOutput {
  /** Aligned with `texts`. */
  translations: string[];
  /** What the model says the input is in, when it is a supported language. */
  sourceLanguage?: LanguageCode;
  usage: ProfileUsage;
}

/**
 * Translate a batch of resume strings.
 *
 * Routed to `translatorModel` — the extractor tier unless configured: this is
 * transcription into another language, not writing, and a writer-tier price
 * would buy nothing a reader can see. Thinking is off (the adapter sets it
 * explicitly). A reply with the wrong number of items is sent back once to be
 * corrected rather than trusted, because a shifted list would put every
 * translation under the wrong heading.
 */
export function makeResumeTranslator(deps: PipelineDeps) {
  return async (input: TranslateInput): Promise<TranslateOutput> => {
    const { texts, target, source } = input;
    if (texts.length === 0) {
      return { translations: [], usage: { inputTokens: 0, outputTokens: 0 } };
    }
    const model = deps.routing.translatorModel ?? deps.routing.extractorModel;
    return nodeSpan(deps, 'resume_translator', model, async (span) => {
      const { value, usage, attempts } = await callWithRepair(
        deps.llm,
        outputSchema(texts.length),
        resumeTranslatorMessages(texts, target, source),
        { model, maxTokens: 16000 },
        deps.repairAttempts,
        (reply) =>
          reply.translations.length === texts.length
            ? null
            : `You returned ${reply.translations.length} strings for ${texts.length} inputs. ` +
              `Return exactly ${texts.length}, one per input, in order.`,
      );
      span.setAttributes({
        ...usageAttributes(usage, attempts),
        // Counts only — never a string of the resume.
        'cvgs.strings': texts.length,
      });
      const detected = LanguageCodeSchema.safeParse(
        value.source_language.trim().toLowerCase().slice(0, 2),
      );
      return {
        translations: value.translations,
        ...(detected.success && { sourceLanguage: detected.data }),
        usage,
      };
    });
  };
}
