import { z } from 'zod';
import {
  LanguageCodeSchema,
  languageEnglishName,
  type LanguageCode,
} from '@resumegraph/core';
import { aiStep, CORRECTIONS, stepMessages } from './ai-steps.js';
import { callWithRepair } from './structured.js';
import { nodeSpan, usageAttributes } from './node-span.js';
import type { PipelineDeps } from './state.js';
import { noUsage, type StepUsage } from './step-usage.js';

/**
 * The same for every request, so the provider prepares and caches it once. How
 * many strings to return is therefore said in the message, and checked in code:
 * the provider cannot enforce an array's length.
 */
const TranslationSchema = z.object({
  source_language: z
    .string()
    .describe(
      'ISO 639-1 code of the language the input strings are in, e.g. "en".',
    ),
  translations: z
    .array(z.string())
    .describe('The translation of each input string, in the same order.'),
});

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
  usage: StepUsage;
}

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
 * A reply with the wrong number of items is sent back once to be
 * corrected rather than trusted, because a shifted list would put every
 * translation under the wrong heading.
 */
export function makeResumeTranslator(deps: PipelineDeps) {
  return async (input: TranslateInput): Promise<TranslateOutput> => {
    const { texts, target, source } = input;
    if (texts.length === 0) {
      return { translations: [], usage: noUsage() };
    }
    const step = aiStep('resume_translator', deps.steps);
    return nodeSpan(deps, 'resume_translator', step.model, async (span) => {
      const { value, usage } = await callWithRepair(
        deps.llm,
        TranslationSchema,
        stepMessages(step, {
          from: source && languageEnglishName(source),
          to: languageEnglishName(target),
          code: target,
          count: texts.length,
          strings: JSON.stringify(texts),
        }),
        step,
        {
          maxRepairs: deps.repairAttempts,
          verify: ({ translations }) =>
            translations.length === texts.length
              ? null
              : CORRECTIONS.wrongCount(translations.length, texts.length),
        },
      );
      span.setAttributes({
        ...usageAttributes(usage),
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
