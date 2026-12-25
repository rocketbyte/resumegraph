import { describe, expect, it } from 'vitest';
import type { ResumeEdit, ResumePresentation } from '@resumekit/schema';
import { carryPresentation } from './carry-edits.js';
import { shownResume } from './finished-resume.js';
import { TailoredResumeSchema, type TailoredResume } from './tailoring.js';

const role = (company: string, ...bullets: string[]) => ({
  company,
  title: 'SRE',
  start: '2020-01',
  end: 'Present',
  bullets,
});
const acme = role('Acme', 'Ran the Acme platform');
const globex = role('Globex', 'Ran the Globex platform');

const written = (
  over: Record<string, unknown> = {},
  placements: unknown[] = [],
): TailoredResume =>
  TailoredResumeSchema.parse({
    resume_object: {
      name: 'Ada Lovelace',
      contact: {},
      summary: 'Keeps systems up.',
      experience: [acme, globex],
      skills: [{ category: 'Cloud', items: ['AWS', 'GCP'] }],
      ...over,
    },
    answer_placements: placements,
  });

const overlay = (
  edits: ResumeEdit[],
  formats?: ResumePresentation['formats'],
): ResumePresentation => ({
  template_id: 'harvard',
  edits,
  ...(formats && { formats }),
  updated_at: '2026-12-25T00:00:00Z',
});

const set = (path: string, value: string | string[]): ResumeEdit => ({
  kind: 'set',
  path,
  value,
});

/** What the candidate sees once their edits are carried onto `next`. */
function carried(
  previous: TailoredResume,
  next: TailoredResume,
  presentation: ResumePresentation,
) {
  const moved = carryPresentation(previous, presentation, next);
  return { moved, shown: shownResume(next, moved) };
}

const bulletsByCompany = (shown: ReturnType<typeof shownResume>) =>
  shown.experience.map((e) => [e.company, e.bullets]);

/** The answer about Terraform, written into the role at `entry_index`. */
const terraform = (entry_index: number) => [
  { entry_index, bullet_index: 1, requirement_ids: ['terraform'] },
];

describe('carryPresentation', () => {
  it('keeps an edited role’s bullets under that employer when the order changes', () => {
    const { shown } = carried(
      written(),
      written({ experience: [globex, acme] }),
      overlay([set('experience.0.bullets', ['My Acme words'])]),
    );
    expect(bulletsByCompany(shown)).toEqual([
      ['Globex', ['Ran the Globex platform']],
      ['Acme', ['My Acme words']],
    ]);
  });

  it('keeps an edited summary', () => {
    const { shown } = carried(
      written(),
      written({ summary: 'A new summary.' }),
      overlay([set('summary', 'My summary.')]),
    );
    expect(shown.summary).toBe('My summary.');
  });

  it('gives an untouched role the new text', () => {
    const { shown } = carried(
      written(),
      written({ experience: [role('Acme', 'Rewritten'), globex] }),
      overlay([set('experience.1.bullets', ['My Globex words'])]),
    );
    expect(bulletsByCompany(shown)).toEqual([
      ['Acme', ['Rewritten']],
      ['Globex', ['My Globex words']],
    ]);
  });

  it('keeps an edited skills group the new version leaves out, without repeating skills', () => {
    const { shown } = carried(
      written(),
      written({ skills: [{ category: 'Platforms', items: ['AWS'] }] }),
      overlay([set('skills.0.items', ['AWS', 'GCP', 'Azure'])]),
    );
    expect(shown.skills).toEqual([
      { category: 'Platforms', items: ['AWS'] },
      { category: 'Cloud', items: ['GCP', 'Azure'] },
    ]);
  });

  it('adds no group when the new version lists every skill of the one left out', () => {
    const { shown } = carried(
      written(),
      written({ skills: [{ category: 'Platforms', items: ['AWS', 'GCP'] }] }),
      overlay([set('skills.0.items', ['AWS'])]),
    );
    expect(shown.skills).toHaveLength(1);
  });

  it('keeps the same role hidden and the others in the chosen order', () => {
    const initech = role('Initech', 'Ran Initech');
    const { shown } = carried(
      written({ experience: [acme, globex, initech] }),
      written({ experience: [globex, initech, acme] }),
      overlay([
        { kind: 'hide', section: 'experience', base: 0 },
        {
          kind: 'reorder',
          section: 'experience',
          order: [{ base: 2 }, { base: 1 }],
        },
      ]),
    );
    expect(shown.experience.map((e) => e.company)).toEqual([
      'Initech',
      'Globex',
    ]);
  });

  it('keeps a changed addition when the number of roles differs', () => {
    const { shown } = carried(
      written(),
      written({ experience: [acme] }),
      overlay([
        {
          kind: 'append',
          ref: 'mine',
          section: 'experience',
          entry: role('Hooli', 'Built things'),
          author: 'candidate',
        },
        set('experience.2.title', 'Principal'),
      ]),
    );
    expect(shown.experience.map((e) => [e.company, e.title])).toEqual([
      ['Acme', 'SRE'],
      ['Hooli', 'Principal'],
    ]);
  });

  it('keeps an edited role the new version no longer has, as it was shown', () => {
    const { shown } = carried(
      written(),
      written({ experience: [globex] }),
      overlay([set('experience.0.bullets', ['My Acme words'])]),
    );
    expect(bulletsByCompany(shown)).toEqual([
      ['Globex', ['Ran the Globex platform']],
      ['Acme', ['My Acme words']],
    ]);
  });

  it('does not bring back an edited role the candidate had hidden', () => {
    const { shown } = carried(
      written(),
      written({ experience: [globex] }),
      overlay([
        set('experience.0.title', 'Lead'),
        { kind: 'hide', section: 'experience', base: 0 },
      ]),
    );
    expect(shown.experience.map((e) => e.company)).toEqual(['Globex']);
  });

  it('formats the same sentence, and drops the format when it now reads differently', () => {
    const next = written({
      experience: [globex, role('Acme', 'Another sentence')],
    });
    const { moved } = carried(
      written(),
      next,
      overlay(
        [],
        [
          { path: 'experience.0.bullets.0', bold: true },
          { path: 'experience.1.bullets.0', italic: true },
        ],
      ),
    );
    expect(moved.formats).toEqual([
      { path: 'experience.0.bullets.0', italic: true },
    ]);
  });

  it('shows the new answer after the candidate’s bullets, in whichever place the role is', () => {
    const next = written(
      {
        experience: [
          globex,
          role('Acme', 'Ran the Acme platform', 'Ran Terraform'),
        ],
      },
      terraform(1),
    );
    const { shown } = carried(
      written(),
      next,
      overlay([set('experience.0.bullets', ['My Acme words'])]),
    );
    expect(bulletsByCompany(shown)).toEqual([
      ['Globex', ['Ran the Globex platform']],
      ['Acme', ['My Acme words', 'Ran Terraform']],
    ]);
  });

  it('adds the new answer when only one bullet of the role was changed', () => {
    const next = written(
      { experience: [role('Acme', 'Reworded', 'Ran Terraform'), globex] },
      terraform(0),
    );
    const { shown } = carried(
      written(),
      next,
      overlay([set('experience.0.bullets.0', 'My Acme words')]),
    );
    expect(shown.experience[0]?.bullets).toEqual([
      'My Acme words',
      'Ran Terraform',
    ]);
  });

  it('shows a sentence the candidate had already written once', () => {
    const next = written(
      {
        experience: [role('Acme', 'Reworded', 'Ran Terraform.'), globex],
      },
      terraform(0),
    );
    const { shown } = carried(
      written(),
      next,
      overlay([set('experience.0.bullets', ['ran terraform'])]),
    );
    expect(shown.experience[0]?.bullets).toEqual(['ran terraform']);
  });

  it('does not put back an answer bullet the candidate removed earlier', () => {
    const before = written(
      { experience: [role('Acme', 'Ran it', 'Ran Terraform'), globex] },
      terraform(0),
    );
    const { shown } = carried(
      before,
      before,
      overlay([set('experience.0.bullets', ['Ran it'])]),
    );
    expect(shown.experience[0]?.bullets).toEqual(['Ran it']);
  });

  it('tells apart employers whose names are not in Latin letters', () => {
    const tokyo = role('東京商事', 'Tokyo work');
    const osaka = role('大阪電機', 'Osaka work');
    const { shown } = carried(
      written({ experience: [tokyo, osaka] }),
      written({ experience: [osaka] }),
      overlay([set('experience.0.bullets', ['My Tokyo words'])]),
    );
    expect(bulletsByCompany(shown)).toEqual([
      ['大阪電機', ['Osaka work']],
      ['東京商事', ['My Tokyo words']],
    ]);
  });

  it('knows a role again when only its title and “Present” are worded differently', () => {
    const translated = {
      ...acme,
      title: 'Ingeniero de fiabilidad',
      end: 'Actualidad',
    };
    const { shown } = carried(
      written({ experience: [translated] }),
      written({ experience: [acme] }),
      overlay([set('experience.0.bullets', ['My words'])]),
    );
    expect(bulletsByCompany(shown)).toEqual([['Acme', ['My words']]]);
  });

  it('tells apart two degrees from one school by their field', () => {
    const msc = (field: string, location = '') => ({
      school: 'MIT',
      degree: 'MSc',
      field,
      location,
    });
    const { shown } = carried(
      written({ education: [msc('CS', 'Boston'), msc('Maths', 'Boston')] }),
      written({ education: [msc('Maths'), msc('CS')] }),
      overlay([{ kind: 'hide', section: 'education', base: 0 }]),
    );
    expect(shown.education.map((e) => e.field)).toEqual(['Maths']);
  });

  it('keeps a renamed skills group hidden when its skills are the same', () => {
    const { shown } = carried(
      written(),
      written({ skills: [{ category: 'Platforms', items: ['GCP', 'AWS'] }] }),
      overlay([{ kind: 'hide', section: 'skills', base: 0 }]),
    );
    expect(shown.skills).toEqual([]);
  });
});
