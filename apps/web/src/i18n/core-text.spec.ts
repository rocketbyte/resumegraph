import { describe, expect, it } from 'vitest';
import {
  CREDITS,
  DENSITIES,
  INK_COLORS,
  KNOWLEDGE_BASE,
  PLANS,
  TEMPLATES,
  THEMES,
  type DensityId,
  type InkId,
  type PlanId,
  type TemplateId,
  type ThemeId,
} from '@cvgs/core';
import { setLocale } from '../paraglide/runtime.js';
import {
  creditsName,
  densityName,
  inkName,
  planIncludes,
  planTagline,
  purchaseLabel,
  ruleStatement,
  templateAtsLine,
  templateDescription,
  themeText,
} from './core-text.js';

const plans = Object.keys(PLANS) as PlanId[];

/*
 * Core's English is the product's statement of each plan, and the marketing
 * site prints it verbatim. The app's English must be the same words, so a
 * change in core that nobody translated fails here rather than shipping two
 * different promises.
 */
describe('plan text follows core', () => {
  it('says exactly what core says, in English', () => {
    for (const plan of plans) {
      expect(planIncludes(plan)).toEqual([...PLANS[plan].includes]);
      expect(planTagline(plan)).toBe(PLANS[plan].tagline);
    }
    expect(planIncludes('credits')).toEqual([...CREDITS.includes]);
    expect(planTagline('credits')).toBe(CREDITS.tagline);
    expect(creditsName()).toBe(CREDITS.name);
  });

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

  it('names a purchase in the reader’s language', () => {
    setLocale('es', { reload: false });
    expect(purchaseLabel({ kind: 'credits', quantity: 10 })).toBe(
      '10 créditos de currículum',
    );
    expect(
      purchaseLabel({ kind: 'subscription', plan: 'pro', term: 'quarterly' }),
    ).toBe('Suscripción Pro, facturación trimestral');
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

  it('says exactly what core says, in English', () => {
    for (const id of templates) {
      expect(templateDescription(id, TEMPLATES[id].description)).toBe(
        TEMPLATES[id].description,
      );
    }
    for (const line of atsLines) expect(templateAtsLine(line)).toBe(line);
    for (const id of Object.keys(THEMES) as ThemeId[]) {
      expect(themeText(id)).toEqual({
        name: THEMES[id].name,
        description: THEMES[id].description,
      });
    }
    for (const id of Object.keys(DENSITIES) as DensityId[]) {
      expect(densityName(id)).toBe(DENSITIES[id].name);
    }
    for (const id of Object.keys(INK_COLORS) as InkId[]) {
      expect(inkName(id)).toBe(INK_COLORS[id].name);
    }
    for (const rule of KNOWLEDGE_BASE.rules) {
      expect(ruleStatement(rule)).toBe(rule.statement);
    }
  });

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
