import { describe, expect, it } from 'vitest';
import type { ResumeObject } from './resume.js';
import {
  applyMergePlan,
  bulletRef,
  entryRef,
  findConflicts,
  matchDeterministically,
  MergePlanSchema,
  normalizeBullet,
  normalizeEmployer,
  normalizeTitle,
  summarizeMerge,
  validatePlan,
  type MergePlan,
} from './merge.js';

function resume(over: Partial<ResumeObject> = {}): ResumeObject {
  return {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [],
    custom_sections: [],
    section_headings: {},
    achievements: [],
    courses: [],
    passions: [],
    languages: [],
    summary: 'Operated resilient infrastructure.',
    skills: [],
    experience: [],
    education: [],
    certifications: [],
    ...over,
  };
}

const role = (over: Partial<ResumeObject['experience'][number]> = {}) => ({
  company: 'Acme Inc.',
  title: 'SRE',
  start: '2020-01',
  end: '2023-06',
  bullets: ['Cut p99 latency 40%'],
  tech: [],
  ...over,
});

describe('normalization', () => {
  it('sees through corporate suffixes and punctuation', () => {
    expect(normalizeEmployer('Acme, Inc.')).toBe(normalizeEmployer('ACME LLC'));
    expect(normalizeEmployer('Åcme GmbH')).toBe(normalizeEmployer('Acme'));
  });

  it('does NOT strip seniority from a title', () => {
    // "Senior Engineer" and "Engineer" at one employer are plausibly a
    // promotion. Collapsing them would erase a career step the candidate earned.
    expect(normalizeTitle('Senior Engineer')).not.toBe(
      normalizeTitle('Engineer'),
    );
  });

  it('treats two spellings of one bullet as one bullet', () => {
    expect(normalizeBullet('Cut p99 latency 40%!')).toBe(
      normalizeBullet('cut  p99 latency 40'),
    );
  });
});

describe('the deterministic pass', () => {
  it('settles an identical re-upload with no residue — so no model is called', () => {
    const existing = resume({ experience: [role()] });
    const { plan, residue } = matchDeterministically(existing, existing);
    expect(residue).toEqual([]);
    expect(plan.entries).toEqual([
      { incoming: 'experience.0', same_as: 'experience.0' },
    ]);
    expect(plan.bullets).toEqual([
      {
        incoming: 'experience.0.bullets.0',
        duplicate_of: 'experience.0.bullets.0',
      },
    ]);
  });

  it('matches the same role written differently', () => {
    const existing = resume({ experience: [role({ company: 'Acme Inc.' })] });
    const incoming = resume({ experience: [role({ company: 'ACME, LLC' })] });
    expect(matchDeterministically(existing, incoming).residue).toEqual([]);
  });

  it('takes an employer the record has never heard of as new, without asking', () => {
    const existing = resume({ experience: [role()] });
    const incoming = resume({ experience: [role({ company: 'Globex' })] });
    const { plan, residue } = matchDeterministically(existing, incoming);
    expect(residue).toEqual([]);
    expect(plan.entries).toEqual([{ incoming: 'experience.0' }]);
  });

  it('leaves a same-employer, different-title case for the model', () => {
    // Promotion, or the same role retitled? The rules cannot tell, so they do
    // not guess — this is exactly what the residue is for.
    const existing = resume({ experience: [role({ title: 'SRE' })] });
    const incoming = resume({
      experience: [role({ title: 'Senior Site Reliability Engineer' })],
    });
    expect(matchDeterministically(existing, incoming).residue).toEqual([
      'experience.0',
    ]);
  });
});

describe('validatePlan', () => {
  const existing = resume({ experience: [role()] });
  const incoming = resume({ experience: [role({ company: 'Globex' })] });

  it('accepts a plan naming only identifiers it was given', () => {
    expect(
      validatePlan(
        { entries: [{ incoming: 'experience.0' }], bullets: [] },
        existing,
        incoming,
      ),
    ).toEqual({ ok: true });
  });

  it('rejects a plan naming an incoming entry that does not exist', () => {
    const result = validatePlan(
      { entries: [{ incoming: 'experience.7' }], bullets: [] },
      existing,
      incoming,
    );
    expect(result.ok).toBe(false);
  });

  it('rejects a plan naming an existing entry that does not exist', () => {
    const result = validatePlan(
      {
        entries: [{ incoming: 'experience.0', same_as: 'experience.9' }],
        bullets: [],
      },
      existing,
      incoming,
    );
    expect(result.ok).toBe(false);
  });

  it('rejects a plan that decides the same thing twice', () => {
    const result = validatePlan(
      {
        entries: [
          { incoming: 'experience.0' },
          { incoming: 'experience.0', same_as: 'experience.0' },
        ],
        bullets: [],
      },
      existing,
      incoming,
    );
    expect(result.ok).toBe(false);
  });

  it('has no field through which prose could arrive', () => {
    // The guarantee is the TYPE. A merged title or a combined bullet in this
    // shape would reopen exactly the hole the design closes.
    const parsed = MergePlanSchema.parse({
      entries: [
        {
          incoming: 'experience.0',
          same_as: 'experience.0',
          title: 'invented',
        },
      ],
      bullets: [],
    });
    expect(parsed.entries[0]).not.toHaveProperty('title');
  });
});

describe('conflicts', () => {
  it('reports a differing end date rather than choosing', () => {
    const existing = resume({ experience: [role({ end: '2023-06' })] });
    const incoming = resume({ experience: [role({ end: '2023-09' })] });
    // Same employer, same title, different dates: a second stint, or a date
    // correction? The rules cannot tell, so they decline and leave it in the
    // residue for the model — which is what the residue is for.
    const { plan, residue } = matchDeterministically(existing, incoming);
    expect(plan.entries).toEqual([]);
    expect(residue).toEqual(['experience.0']);

    // The decision the model would return for this case.
    const matched: MergePlan = {
      entries: [{ incoming: 'experience.0', same_as: 'experience.0' }],
      bullets: [],
    };

    const conflicts = findConflicts(matched, existing, incoming);
    expect(conflicts).toEqual([
      {
        existing: 'experience.0',
        incoming: 'experience.0',
        field: 'end',
        existing_value: '2023-06',
        incoming_value: '2023-09',
      },
    ]);
  });

  it('leaves the stored value in place when nobody resolved it', () => {
    const existing = resume({ experience: [role({ end: '2023-06' })] });
    const incoming = resume({ experience: [role({ end: '2023-09' })] });
    const { resume: merged } = applyMergePlan(
      existing,
      incoming,
      {
        entries: [{ incoming: 'experience.0', same_as: 'experience.0' }],
        bullets: [],
      },
      [],
    );
    expect(merged.experience[0].end).toBe('2023-06');
  });

  it('honors the candidate’s choice exactly', () => {
    const existing = resume({ experience: [role({ end: '2023-06' })] });
    const incoming = resume({ experience: [role({ end: '2023-09' })] });
    const { resume: merged } = applyMergePlan(
      existing,
      incoming,
      {
        entries: [{ incoming: 'experience.0', same_as: 'experience.0' }],
        bullets: [],
      },
      [{ existing: 'experience.0', field: 'end', keep: 'incoming' }],
    );
    expect(merged.experience[0].end).toBe('2023-09');
  });
});

describe('applying a plan', () => {
  it('unions bullets onto a matched role and drops the duplicates', () => {
    const existing = resume({
      experience: [role({ bullets: ['Cut p99 latency 40%'] })],
    });
    const incoming = resume({
      experience: [
        role({
          bullets: ['Cut p99 latency 40%', 'Ran the Kubernetes migration'],
        }),
      ],
    });
    const { plan } = matchDeterministically(existing, incoming);
    const { resume: merged } = applyMergePlan(existing, incoming, plan);
    expect(merged.experience[0].bullets).toEqual([
      'Cut p99 latency 40%',
      'Ran the Kubernetes migration',
    ]);
  });

  it('appends a role the record does not hold', () => {
    const existing = resume({ experience: [role()] });
    const incoming = resume({ experience: [role({ company: 'Globex' })] });
    const { plan } = matchDeterministically(existing, incoming);
    const { resume: merged } = applyMergePlan(existing, incoming, plan);
    expect(merged.experience).toHaveLength(2);
    expect(merged.experience[1].company).toBe('Globex');
  });

  it('unions skills, education and certifications without repeating them', () => {
    const existing = resume({
      skills: [{ category: 'Infra', items: ['Kubernetes'] }],
      certifications: ['CKA'],
      education: [{ school: 'UCL', degree: 'BSc' }],
    });
    const incoming = resume({
      skills: [{ category: 'infra', items: ['kubernetes', 'Terraform'] }],
      certifications: ['cka', 'CKAD'],
      education: [{ school: 'UCL', degree: 'BSc' }, { school: 'MIT' }],
    });
    const { resume: merged } = applyMergePlan(existing, incoming, {
      entries: [],
      bullets: [],
    });
    expect(merged.skills).toHaveLength(1);
    expect(merged.skills[0].items).toEqual(['Kubernetes', 'Terraform']);
    expect(merged.certifications).toEqual(['CKA', 'CKAD']);
    expect(merged.education).toHaveLength(2);
  });
});

/**
 * The test the whole change exists for.
 *
 * Over arbitrary inputs and any valid plan, every string in the result appears in
 * one of the inputs. This is what makes "the merge cannot invent" a property of
 * the code rather than a claim about a prompt — and it is only checkable because
 * the plan's vocabulary is closed.
 */
describe('the guarantee', () => {
  const stringsIn = (value: unknown): string[] => {
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(stringsIn);
    if (value && typeof value === 'object')
      return Object.values(value).flatMap(stringsIn);
    return [];
  };

  // A small generated corpus: enough shapes to exercise matched, new, duplicate
  // and conflicting cases without a property-testing dependency.
  const companies = ['Acme Inc.', 'ACME LLC', 'Globex', 'Initech'];
  const titles = ['SRE', 'Senior Engineer', 'Platform Engineer'];
  const bullets = [
    'Cut p99 latency 40%',
    'Ran the migration',
    'Led four people',
  ];
  const dates = [
    ['2020-01', '2023-06'],
    ['2018-03', '2020-01'],
  ];

  const cases: Array<[ResumeObject, ResumeObject]> = [];
  for (const c of companies)
    for (const t of titles)
      for (const [start, end] of dates) {
        cases.push([
          resume({
            experience: [role({ company: 'Acme Inc.', bullets: [bullets[0]] })],
            skills: [{ category: 'Infra', items: ['Kubernetes'] }],
            certifications: ['CKA'],
          }),
          resume({
            experience: [
              role({
                company: c,
                title: t,
                start,
                end,
                bullets: bullets.slice(0, 2),
              }),
            ],
            skills: [{ category: 'Infra', items: ['Terraform'] }],
            certifications: ['CKAD'],
          }),
        ]);
      }

  it.each([
    ['no resolutions', [] as const],
    [
      'keeping the incoming value',
      [{ existing: 'experience.0', field: 'end', keep: 'incoming' }] as const,
    ],
  ])('invents nothing, %s', (_label, resolutions) => {
    for (const [existing, incoming] of cases) {
      const { plan } = matchDeterministically(existing, incoming);
      // Also exercise the model's job: force a match the rules declined.
      const forced: MergePlan = {
        entries: [{ incoming: entryRef(0), same_as: entryRef(0) }],
        bullets: [{ incoming: bulletRef(0, 0), duplicate_of: bulletRef(0, 0) }],
      };
      for (const candidate of [plan, forced]) {
        expect(validatePlan(candidate, existing, incoming).ok).toBe(true);
        const { resume: merged } = applyMergePlan(
          existing,
          incoming,
          candidate,
          [...resolutions],
        );
        const allowed = new Set([
          ...stringsIn(existing),
          ...stringsIn(incoming),
        ]);
        for (const s of stringsIn(merged)) {
          expect(allowed.has(s)).toBe(true);
        }
      }
    }
  });
});

describe('the summary', () => {
  it('counts what would change, from the incoming resume rather than the plan', () => {
    const existing = resume({
      experience: [role({ bullets: ['Cut p99 latency 40%'] })],
    });
    const incoming = resume({
      experience: [
        role({ bullets: ['Cut p99 latency 40%', 'Ran the migration'] }),
        role({ company: 'Globex', bullets: ['Built the thing'] }),
      ],
    });
    const { plan } = matchDeterministically(existing, incoming);
    const summary = summarizeMerge(
      plan,
      incoming,
      findConflicts(plan, existing, incoming),
    );
    expect(summary).toEqual({
      new_entries: 1,
      matched_entries: 1,
      duplicate_bullets: 1,
      new_bullets: 2,
      conflicts: 0,
    });
  });
});
