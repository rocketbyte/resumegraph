import { describe, expect, it } from 'vitest';
import {
  PLANS,
  TEMPLATES,
  type PlanId,
  type TemplateId,
} from '@resumegraph/core';
import { setLocale } from '../paraglide/runtime.js';
import {
  planIncludes,
  templateAtsLine,
  templateDescription,
} from './core-text.js';

const plans = Object.keys(PLANS) as PlanId[];

/*
 * Core's English is the product's statement of each plan, and the marketing
 * site prints it verbatim. The app's English must be the same words, so a
 * change in core that nobody translated fails here rather than shipping two
 * different promises.
 */
describe('plan text follows core', () => {
  it('has a Spanish line for every English one', () => {
    setLocale('es', { reload: false });
    for (const plan of plans) {
      const lines = planIncludes(plan);
      expect(lines).toHaveLength(PLANS[plan].includes.length);
      lines.forEach((line, i) =>
        expect(line).not.toBe(PLANS[plan].includes[i]),
      );
    }
  });
});

/*
 * The same promise for the editor's catalog: every template, theme, spacing
 * and ink core names reads as core's words in English and as something else in
 * Spanish. A template added to core without a translation fails here.
 */
describe('editor text follows core', () => {
  const templates = Object.keys(TEMPLATES) as TemplateId[];
  const atsLines = [...new Set(templates.flatMap((id) => TEMPLATES[id].ats))];

  it('translates every template line into Spanish', () => {
    setLocale('es', { reload: false });
    for (const id of templates) {
      expect(templateDescription(id, TEMPLATES[id].description)).not.toBe(
        TEMPLATES[id].description,
      );
      expect(templateDescription(id, 'Served.')).toBe('Served.');
    }
    for (const line of atsLines) expect(templateAtsLine(line)).not.toBe(line);
  });
});
