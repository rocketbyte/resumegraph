import { describe, expect, it } from 'vitest';
import {
  bulletBudget,
  careerYears,
  groundLocations,
  groundSkills,
  keepTitles,
  leadWithProof,
  dropOversight,
  ownHeadline,
  tidySkills,
  rolesLeftOut,
  roomForMore,
  unsupportedClaims,
  enforceBulletBudget,
  qualitySignals,
  unknownEmployers,
  unsourcedFigures,
} from './resume-quality.js';
import type { TailoredResume } from './tailoring.js';

const NOW = new Date('2026-09-01');

function entry(company: string, end: string, bullets: string[]) {
  return {
    company,
    title: 'Engineer',
    start: '2010-01',
    end,
    bullets,
    tech: [],
  };
}

function tailored(
  experience: ReturnType<typeof entry>[],
  answer_placements: TailoredResume['answer_placements'] = [],
): TailoredResume {
  return {
    resume_object: {
      name: 'Ada',
      contact: {},
      links: [],
      summary: 'Engineer.',
      skills: [],
      experience,
      education: [],
      certifications: [],
    },
    changes: [],
    answer_placements,
    still_missing: [],
  } as unknown as TailoredResume;
}

const bullets = (n: number) => Array.from({ length: n }, (_, i) => `b${i}`);

describe('bullet budget', () => {
  it('gives recent roles more room than old ones', () => {
    expect(bulletBudget(0, 'Present', NOW)).toBe(6);
    expect(bulletBudget(1, '2024-01', NOW)).toBe(5);
    expect(bulletBudget(2, '2020-01', NOW)).toBe(4);
    expect(bulletBudget(1, '2012-01', NOW)).toBe(2);
  });

  it('keeps a role’s first bullets and every bullet written from an answer', () => {
    const input = tailored(
      [entry('A', 'Present', bullets(3)), entry('B', '2012-06', bullets(4))],
      [{ entry_index: 1, bullet_index: 3, requirement_ids: ['terraform'] }],
    );
    const { tailored: out, trimmed } = enforceBulletBudget(input, NOW);

    expect(trimmed).toBe(2);
    expect(out.resume_object.experience[0].bullets).toEqual(bullets(3));
    expect(out.resume_object.experience[1].bullets).toEqual(['b0', 'b3']);
    expect(out.answer_placements[0].bullet_index).toBe(1);
  });

  it('leaves a resume within budget untouched', () => {
    const input = tailored([entry('A', 'Present', bullets(6))]);
    expect(enforceBulletBudget(input, NOW)).toEqual({
      tailored: input,
      trimmed: 0,
    });
  });
});

describe('proof first', () => {
  const job = {
    requirements: [
      {
        id: 'go',
        text: 'Go',
        priority: 'must_have' as const,
        keywords: ['Go'],
      },
    ],
  };

  it('opens a role with the bullet that proves a must-have, answers following it', () => {
    const input = tailored(
      [
        entry('A', 'Present', [
          'Used Google Docs',
          'Ran on-call',
          'Built it in Go',
        ]),
      ],
      [
        { entry_index: 0, bullet_index: 2, requirement_ids: ['go'] },
        { entry_index: 0, bullet_index: 0, requirement_ids: ['docs'] },
      ],
    );
    const out = leadWithProof(input, job);
    expect(out.resume_object.experience[0].bullets).toEqual([
      'Built it in Go',
      'Used Google Docs',
      'Ran on-call',
    ]);
    expect(out.answer_placements.map((p) => p.bullet_index)).toEqual([0, 1]);
  });
});

describe('the skills list', () => {
  it('names each skill once and leaves certifications to their own section', () => {
    const { skills } = tidySkills({
      certifications: ['Certified Public Accountant (CPA)', 'Python Associate'],
      skills: [
        { category: 'Tools', items: ['Excel', 'Python', 'excel'] },
        { category: 'Certifications', items: ['CPA'] },
      ],
    });
    expect(skills).toEqual([{ category: 'Tools', items: ['Excel', 'Python'] }]);
  });
});

describe('work that someone else signed off', () => {
  it('drops a boss from the end of a line and keeps every other clause', () => {
    const bullets = (...lines: string[]) =>
      dropOversight({
        summary: '',
        experience: [entry('A', 'Present', lines)],
      }).experience[0].bullets;
    expect(
      bullets(
        'Prepare the accounts; the controller reviews them.',
        'Prepare the accounts in Excel, reviewed by the controller.',
        'Found an error, reviewed by the controller within a day',
        'Validated a test, approved by the FDA.',
      ),
    ).toEqual([
      'Prepare the accounts.',
      'Prepare the accounts in Excel.',
      'Found an error, reviewed by the controller within a day',
      'Validated a test, approved by the FDA.',
    ]);
  });
});

describe('the headline', () => {
  const headline = (text: string, title = 'Data Engineer') =>
    ownHeadline(
      {
        headline: text,
        experience: [{ ...entry('A', 'Present', ['x']), title }],
      },
      'Lead Data Engineer',
    ).headline;

  it('claims no title from the posting that the candidate never held', () => {
    expect(headline('Lead Data Engineer')).toBe('Data Engineer');
    expect(headline('Lead Data Engineer | Airflow, dbt')).toBe(
      'Data Engineer | Airflow, dbt',
    );
    expect(headline('Lead Data Engineer | Data Engineer, Airflow')).toBe(
      'Data Engineer, Airflow',
    );
    expect(headline('Lead Data Engineer candidate | Airflow, dbt')).toBe(
      'Data Engineer | Airflow, dbt',
    );
  });

  it('leaves a longer title that opens like the posting’s', () => {
    for (const title of ['Lead Data Engineer II', 'Lead Data Engineering']) {
      expect(headline(`${title} | Airflow`, title)).toBe(`${title} | Airflow`);
    }
  });

  it('keeps a title that was held, and a stated move', () => {
    expect(headline('Lead Data Engineer', 'Lead Data Engineer')).toBe(
      'Lead Data Engineer',
    );
    expect(headline('Data Engineer moving to Lead Data Engineer')).toBe(
      'Data Engineer moving to Lead Data Engineer',
    );
  });
});

describe('roles of the resume', () => {
  it('counts a role that was dropped, not one only the career record has', () => {
    const [a, b, c] = ['Acme', 'Birch', 'Cedar'].map((name) =>
      entry(name, '2020-01', ['x']),
    );
    const record = tailored([a, b, c]).resume_object as never;
    const text = 'Engineer, Acme\nEngineer, Birch';
    expect(rolesLeftOut({ experience: [a] }, text, record)).toBe(1);
    expect(rolesLeftOut({ experience: [a, b] }, text, record)).toBe(0);
  });

  it('knows a role the career record spells or dates another way', () => {
    const written = entry('Acme Inc.', '2020-01', ['x']);
    for (const recorded of [{ start: '2010' }, { start: '2010-02' }]) {
      const record = tailored([
        { ...entry('Acme', '2020', ['x']), ...recorded },
      ]).resume_object as never;
      expect(
        rolesLeftOut({ experience: [written] }, 'Engineer, Acme Inc.', record),
      ).toBe(0);
    }
  });

  it('neither asks for nor writes the title held before a promotion', () => {
    const before = entry('Acme', '2019-12', ['x']);
    const after = {
      ...entry('Acme', 'Present', ['x']),
      title: 'Senior Engineer',
      start: '2020-01',
    };
    // The resume being rewritten gives both as one job.
    const text = 'Senior Engineer, Acme, 2010 – Present';
    const written = { experience: [{ ...after, start: before.start }] };
    for (const record of [[before], [before, after]]) {
      const grounding = tailored(record).resume_object as never;
      expect(keepTitles(written, text, grounding)).toEqual(written);
    }
    const both = tailored([before, after]).resume_object as never;
    expect(rolesLeftOut({ experience: [after] }, text, both)).toBe(0);
  });
});

describe('a role whose employer the writer lost', () => {
  it('gets it back from the record', () => {
    const role = entry('Acme', 'Present', ['x']);
    const grounding = tailored([role]).resume_object as never;
    const written = { experience: [{ ...role, company: 'Engineer' }] };
    expect(
      keepTitles(written, 'Engineer, Acme, 2010-01', grounding).experience[0]
        .company,
    ).toBe('Acme');
  });
});

describe('a draft that leaves out what it had room for', () => {
  const text = `Ada, +44 20 7946 0000
Acme, Engineer, 2010-01 – Present
Cut costs by 30%. Supervised 12 people.
Skills: Excel`;
  const excel = { id: 'excel', keywords: ['Excel'] };
  const draft = (summary: string, ...bullets: string[]) =>
    roomForMore(
      { summary, experience: [entry('Acme', 'Present', bullets)] },
      text,
      [excel],
      NOW,
    );

  it('names the role with room and the must-have the summary skips', () => {
    expect(draft('Engineer.', 'Cut costs by 30%')).toEqual({
      roles: [0],
      unproven: ['excel'],
    });
  });

  it('asks for nothing when no figure is lost, whatever the dates say', () => {
    expect(
      draft('Engineer who uses Excel.', 'Cut costs by 30%', 'Supervised 12'),
    ).toEqual({ roles: [], unproven: [] });
  });
});

describe('a title and the headline', () => {
  it('does not lend a role the longer title of the headline', () => {
    const role = { ...entry('Acme', 'Present', ['x']), title: 'Engineer' };
    const grounding = tailored([role]).resume_object as never;
    const written = { experience: [{ ...role, title: 'Engineer, Payments' }] };
    const text = 'Ada — Engineer, Payments. Engineer, Acme, 2010-01.';
    expect(keepTitles(written, text, grounding).experience[0].title).toBe(
      'Engineer',
    );
  });
});

describe('figures must come from the candidate', () => {
  const resume = (bulletsIn: string[], summary = 'Engineer.') => ({
    summary,
    experience: [entry('A', 'Present', bulletsIn)],
  });

  it('accepts figures the resume or the answers state, however written', () => {
    const sources = [
      'Cut p99 latency by 38 percent for 4,000 req/s; team of three.',
      'Managed a $2 million budget, twice the size since 2019.',
    ];
    const out = resume([
      'Cut p99 latency 38% at 4k requests per second',
      'Led a team of 3 on a $2M budget since 2019',
    ]);
    expect(unsourcedFigures(out, sources)).toEqual([]);
  });

  it('flags an invented or derived figure by location only', () => {
    const out = resume(['Reduced close time by 60%'], 'Saved 25 hours a week.');
    expect(
      unsourcedFigures(out, ['Close went from 10 days to 4 days.']),
    ).toEqual(['summary', 'experience[0].bullets[0]']);
  });

  it('lets the summary count the employers it lists, and no more', () => {
    // "In two companies" was refused on every attempt, and no resume came.
    const out = (summary: string) => ({
      ...resume([], summary),
      experience: [entry('Acme', 'Present', []), entry('Globex', '2020', [])],
    });
    const text = 'Acme, Globex';
    expect(
      unsourcedFigures(out('Data work in two companies.'), [text]),
    ).toEqual([]);
    expect(
      unsourcedFigures(out('Data work in six companies.'), [text]),
    ).toEqual(['summary']);
  });

  it('does not read names with digits as claims', () => {
    const out = resume(['Ran K8s on EC2 and S3 with 2FA; SOC 2 audit passed']);
    expect(unsourcedFigures(out, ['Kubernetes on AWS', 'SOC 2'])).toEqual([]);
  });

  it('takes "one" for a figure only when it measures something', () => {
    // A letter that ranked "each one by risk" was refused on every attempt.
    const out = resume(
      ['Rank each one by risk, one of the main duties'],
      'Saved one million euros.',
    );
    expect(unsourcedFigures(out, ['Ranks findings by risk.'])).toEqual([
      'summary',
    ]);
  });
});

describe('employers must be the candidate’s', () => {
  it('matches the resume regardless of punctuation and suffixes', () => {
    const out = { experience: [entry('Digital Enhancements', 'Present', [])] };
    expect(
      unknownEmployers(out, 'Digital Enhancements, LLC. — Tech Lead'),
    ).toEqual([]);
  });

  it('flags an employer in neither the resume nor the record', () => {
    const out = {
      experience: [
        entry('Acme', 'Present', []),
        entry('Globex', '2020-01', []),
      ],
    };
    expect(unknownEmployers(out, 'Acme Corp')).toEqual(['experience[1]']);
    expect(
      unknownEmployers(out, 'Acme Corp', {
        experience: [entry('Globex', '2020-01', [])],
      }),
    ).toEqual([]);
  });
});

describe('quality signals', () => {
  it('counts coverage, jargon and first person without returning text', () => {
    const signals = qualitySignals(
      {
        summary: 'I am a results-driven engineer who leveraged Go.',
        skills: [{ category: 'Backend', items: ['Go'] }],
        experience: [entry('A', 'Present', ['Built a robust API in Go'])],
        certifications: [],
      },
      {
        requirements: [
          { id: 'go', text: 'Go', priority: 'must_have', keywords: ['Go'] },
          {
            id: 'k8s',
            text: 'Kubernetes',
            priority: 'must_have',
            keywords: ['Kubernetes'],
          },
          {
            id: 'tf',
            text: 'Terraform',
            priority: 'nice_to_have',
            keywords: ['Terraform'],
          },
        ],
      },
    );
    expect(signals).toEqual({
      must_have_keyword_coverage: 50,
      jargon_phrases: 3,
      first_person: 1,
      summary_words: 8,
      lead_bullet_relevance: 100,
    });
  });
});

describe('first person', () => {
  const count = (bullet: string) =>
    qualitySignals(
      {
        summary: '',
        skills: [],
        experience: [entry('A', 'Present', [bullet])],
        certifications: [],
      },
      { requirements: [] },
    ).first_person;

  // Each one counted wrongly sends an honest resume back, twice.
  it.each([
    'Coordinated Phase I and Phase II oncology trials',
    'Educated patients with Type I diabetes',
    'Taught Algebra I classes to ninth graders',
    'Dispensed Schedule I controlled substances',
    'Coordinó la Fase I del ensayo clínico',
    'Trató la diabetes tipo I en consulta',
    'Charge nurse at Our Lady of Lourdes Hospital',
    'Tuned disk I/O on the I-95 toll servers',
    'Opened the store in Portland, ME',
    'Inspected a coal mine every week',
  ])('is not a numeral, a name or a place: %s', (bullet) => {
    expect(count(bullet)).toBe(0);
  });

  it.each([
    'About half of the operators are ones I wrote',
    'Repeated the control I added there',
    'Cared for patients with an ICU nurse beside me',
    'My team shipped it',
    'Trained a colleague of mine.',
    'Word is not demonstrated in the resume',
  ])('is found wherever it stands: %s', (bullet) => {
    expect(count(bullet)).toBe(1);
  });
});

describe('every fact the writer states is one the candidate stated', () => {
  const RESUME = `Ada Lovelace
Sr. Software Engineer — Acme Corp (2019-03 – Present)
Engineer — Globex (2015-01 – 2019-02)
BSc Computer Science, University of London, 2014
AWS Certified Solutions Architect – Associate`;

  function resumeWith(over: Record<string, unknown> = {}) {
    return {
      summary: 'Backend engineer.',
      experience: [
        {
          ...entry('Acme Corp', 'Present', []),
          title: 'Senior Software Engineer',
          start: '2019-03',
        },
        {
          ...entry('Globex', '2019-02', []),
          title: 'Engineer',
          start: '2015-01',
        },
      ],
      education: [{ school: 'University of London' }],
      certifications: ['AWS Solutions Architect Associate'],
      ...over,
    };
  }

  it('accepts the resume’s own facts, abbreviations and all', () => {
    const claims = unsupportedClaims(
      resumeWith(),
      { resumeText: RESUME, answers: [] },
      NOW,
    );
    expect(Object.values(claims).flat()).toEqual([]);
  });

  it('flags a promotion, a moved date, a borrowed certification and a new school', () => {
    const resume = resumeWith({
      experience: [
        {
          ...entry('Acme Corp', 'Present', []),
          title: 'Staff Software Engineer',
          start: '2019-03',
        },
        {
          ...entry('Globex', '2019-02', []),
          title: 'Engineer',
          start: '2013-01',
        },
      ],
      education: [{ school: 'Stanford University' }],
      certifications: ['CPA'],
    });
    const claims = unsupportedClaims(
      resume,
      { resumeText: RESUME, answers: [] },
      NOW,
    );
    expect(claims.titles).toEqual(['experience[0].title']);
    expect(claims.dates).toEqual(['experience[1].dates']);
    expect(claims.certifications).toEqual(['certifications[0]']);
    expect(claims.schools).toEqual(['education[0]']);
  });

  it('allows the years of experience the dates support, and no more', () => {
    const experience = resumeWith().experience;
    expect(careerYears(experience, NOW)).toEqual(['n:11', 'n:10']);
    const ok = unsupportedClaims(
      resumeWith({ summary: 'Engineer with 11 years of experience.' }),
      { resumeText: RESUME, answers: [] },
      NOW,
    );
    expect(ok.figures).toEqual([]);
    const inflated = unsupportedClaims(
      resumeWith({ summary: 'Engineer with 15 years of experience.' }),
      { resumeText: RESUME, answers: [] },
      NOW,
    );
    expect(inflated.figures).toEqual(['summary']);
  });
});

describe('a job is not placed where the candidate lives', () => {
  const written = {
    contact: { location: 'Portland, OR' },
    experience: [
      { ...entry('Acme', 'Present', []), location: 'Portland, OR' },
      { ...entry('Globex', '2019-02', []), location: 'Seattle, WA' },
    ],
  };
  const locations = (resumeText: string) =>
    groundLocations(written, resumeText).experience.map((e) => e.location);

  it('drops the city beside the contact details, and keeps one the resume gives a job', () => {
    expect(
      locations('ada@example.com | Portland, OR\nAcme\nGlobex, Seattle, WA'),
    ).toEqual([undefined, 'Seattle, WA']);
    expect(
      locations('ada@example.com | Portland, OR\nAcme, Portland\nGlobex'),
    ).toEqual(['Portland, OR', 'Seattle, WA']);
    expect(
      locations('ada@example.com\nAcme, Portland, OR\nGlobex, Seattle, WA'),
    ).toEqual(['Portland, OR', 'Seattle, WA']);
  });
});

describe('skills the candidate never mentioned are dropped', () => {
  it('keeps aliases and answered skills, drops stuffed ones', () => {
    const resume = {
      skills: [
        {
          category: 'Infra',
          items: ['Kubernetes', 'Terraform', 'Amazon Web Services (AWS)'],
        },
        { category: 'Finance', items: ['SAP'] },
      ],
      experience: [
        { ...entry('Acme', 'Present', []), tech: ['Golang', 'Kafka'] },
      ],
    };
    const { resume: out, dropped } = groundSkills(resume, {
      resumeText: 'Ran K8s on AWS; services in Go.',
      answers: ['Yes — I used Terraform for two years.'],
    });
    expect(out.skills).toEqual([
      {
        category: 'Infra',
        items: ['Kubernetes', 'Terraform', 'Amazon Web Services (AWS)'],
      },
    ]);
    expect(out.experience[0].tech).toEqual(['Golang']);
    expect(dropped).toBe(2);
  });
});
