import { describe, expect, it } from 'vitest';
import {
  currentLineage,
  languageStates,
  reusableTranslations,
  textsToTranslate,
  translatableText,
  withPresentIn,
  withTranslations,
} from './translation.js';
import { dateOrder } from '@resumekit/schema';
import { asRunDocument } from './from-record.js';
import { shownResume } from './finished-resume.js';
import { ResumeObjectSchema } from '@resumekit/schema';
import { TailoredResumeSchema } from './tailoring.js';

const resume = ResumeObjectSchema.parse({
  name: 'Ada Lovelace',
  contact: { email: 'ada@example.com', phone: '+1 555', location: 'London' },
  links: [{ label: 'Portfolio', url: 'https://ada.dev' }],
  headline: 'Site Reliability Engineer',
  summary: 'Keeps systems up.',
  skills: [{ category: 'Infrastructure', items: ['Kubernetes', 'On-call'] }],
  experience: [
    {
      company: 'Acme',
      title: 'SRE',
      start: '2020-01',
      end: 'Present',
      bullets: ['Cut p99 latency 40%', 'On-call'],
      tech: ['Go'],
    },
  ],
  languages: [{ name: 'Spanish', level: 'fluent' }],
});

describe('what is translated', () => {
  it('sends text, never facts', () => {
    const texts = translatableText(resume).map((f) => f.text);
    for (const fact of [
      'Ada Lovelace',
      'ada@example.com',
      '+1 555',
      'https://ada.dev',
      'Acme',
      '2020-01',
      'Present',
      'Go',
    ]) {
      expect(texts).not.toContain(fact);
    }
    expect(texts).toContain('Cut p99 latency 40%');
    expect(texts).toContain('Portfolio');
  });

  it('adds the default section names only when asked', () => {
    const paths = (o?: { defaultHeadings?: boolean }) =>
      translatableText(resume, o).map((f) => f.path);
    expect(paths()).not.toContain('section_headings.experience');
    expect(paths({ defaultHeadings: true })).toContain(
      'section_headings.experience',
    );
  });

  it('sends a repeated string once', () => {
    // "On-call" is both a skill and a bullet.
    const pending = textsToTranslate(translatableText(resume), new Map());
    expect(pending.filter((t) => t === 'On-call')).toHaveLength(1);
  });

  it('writes translations back without touching anything else', () => {
    const fields = translatableText(resume);
    const translated = new Map(fields.map((f) => [f.path, `ES:${f.text}`]));
    const out = withTranslations(resume, translated);
    expect(out.summary).toBe('ES:Keeps systems up.');
    expect(out.experience[0]?.bullets[0]).toBe('ES:Cut p99 latency 40%');
    expect(out.experience[0]?.company).toBe('Acme');
    expect(out.contact.email).toBe('ada@example.com');
    expect(out.experience[0]?.end).toBe('Present');
  });
  it('says "Present" in the target language, and still reads it as ongoing', () => {
    const spanish = withPresentIn(resume, 'es');
    expect(spanish.experience[0]?.end).toBe('Actualidad');
    expect(dateOrder(spanish.experience[0]?.end)).toBe(Infinity);
    expect(withPresentIn(spanish, 'en').experience[0]?.end).toBe('Present');
    expect(withPresentIn(spanish, 'ja').experience[0]?.start).toBe('2020-01');
  });
});

describe('translation memory', () => {
  it('reuses a translation made in the same direction', () => {
    const known = reusableTranslations(
      'en',
      'es',
      { from: 'en', pairs: [{ source: 'Hello', target: 'Hola' }] },
      undefined,
    );
    expect(known.get('Hello')).toBe('Hola');
  });

  it('reuses one made in the other direction', () => {
    // Spanish → English earlier; now the English is going back to Spanish.
    const known = reusableTranslations('en', 'es', undefined, {
      from: 'es',
      pairs: [{ source: 'Hola', target: 'Hello' }],
    });
    expect(known.get('Hello')).toBe('Hola');
  });

  it('sends only what it cannot reuse', () => {
    const fields = [
      { path: 'a', text: 'Hello' },
      { path: 'b', text: 'New bullet' },
    ];
    expect(textsToTranslate(fields, new Map([['Hello', 'Hola']]))).toEqual([
      'New bullet',
    ]);
  });

  it('ignores memory made between other languages', () => {
    const known = reusableTranslations(
      'en',
      'es',
      { from: 'fr', pairs: [{ source: 'Bonjour', target: 'Hola' }] },
      undefined,
    );
    expect(known.size).toBe(0);
  });
});

describe('lineage', () => {
  it('stays when the main is unchanged, and restarts when it changed', () => {
    expect(currentLineage('h1', { content_hash: 'h1', lineage: 'g0' })).toBe(
      'g0',
    );
    expect(currentLineage('h2', { content_hash: 'h1', lineage: 'g0' })).toBe(
      'h2',
    );
    expect(currentLineage('h3', undefined)).toBe('h3');
  });

  it('marks each version current, saved or outdated', () => {
    expect(
      languageStates('es', 'g1', [
        { language: 'es', lineage: 'g1' },
        { language: 'en', lineage: 'g1' },
        { language: 'fr', lineage: 'g0' },
      ]).versions,
    ).toEqual([
      { language: 'es', state: 'current' },
      { language: 'en', state: 'saved' },
      { language: 'fr', state: 'outdated' },
    ]);
  });
});

describe('a translated resume becomes the main document', () => {
  it('round-trips through the run’s own shape', () => {
    const written = TailoredResumeSchema.parse({
      resume_object: { ...resume, languages: undefined },
    });
    const { result, edits } = asRunDocument(resume, written);
    const shown = shownResume(result, {
      template_id: 'harvard',
      edits,
      updated_at: '2026-09-26T00:00:00Z',
    });
    expect(shown).toEqual(resume);
  });
});
