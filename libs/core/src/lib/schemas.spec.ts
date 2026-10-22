import { JobSpecSchema, RequirementSchema, type JobSpec } from './job.js';
import { requirementsOf, summarizeJob } from './runs-contract.js';
import { GapReportSchema, MatchSchema } from './gap.js';
import {
  CANDIDATE_ONLY_FIELDS,
  ResumeObjectSchema,
  asResumeObject,
} from '@resumekit/schema';
import { TailoredResumeSchema } from './tailoring.js';
import { parse, safeParse, ValidationError } from './errors.js';

const requirement = {
  id: 'kubernetes',
  text: 'Operate Kubernetes in production',
  priority: 'must_have' as const,
  keywords: ['kubernetes'],
};

describe('JobSpec', () => {
  it('parses a valid job spec', () => {
    const spec = parse(JobSpecSchema, {
      title: 'SRE',
      requirements: [requirement],
    });
    expect(spec.requirements[0].id).toBe('kubernetes');
    // defaults applied
    expect(spec.company).toBe('');
  });

  it('rejects an invalid priority', () => {
    const res = safeParse(RequirementSchema, {
      ...requirement,
      priority: 'critical',
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toBeInstanceOf(ValidationError);
      expect(res.error.issues.some((i) => i.path.includes('priority'))).toBe(
        true,
      );
    }
  });

  it('rejects empty keywords', () => {
    const res = safeParse(RequirementSchema, { ...requirement, keywords: [] });
    expect(res.ok).toBe(false);
  });

  it('rejects a non-kebab id', () => {
    const res = safeParse(RequirementSchema, { ...requirement, id: 'K8s Ops' });
    expect(res.ok).toBe(false);
  });
});

describe('GapReport', () => {
  const strong = { requirement_id: 'kubernetes', evidence: 'strong' as const };
  const weak = {
    requirement_id: 'terraform',
    evidence: 'none' as const,
    question: 'Have you used Terraform?',
  };

  it('parses a valid gap report', () => {
    const report = parse(GapReportSchema, {
      match_score: 62,
      verdict: 'partial fit',
      matches: [strong, weak],
    });
    expect(report.match_score).toBe(62);
  });

  it('rejects a score outside 0-100', () => {
    const res = safeParse(GapReportSchema, {
      match_score: 120,
      verdict: 'x',
      matches: [],
    });
    expect(res.ok).toBe(false);
  });

  it('rejects a non-integer score', () => {
    const res = safeParse(GapReportSchema, {
      match_score: 62.5,
      verdict: 'x',
      matches: [],
    });
    expect(res.ok).toBe(false);
  });

  it('requires a question when evidence is not strong', () => {
    const res = safeParse(MatchSchema, {
      requirement_id: 'terraform',
      evidence: 'none',
    });
    expect(res.ok).toBe(false);
  });

  it('accepts strong evidence with no question', () => {
    const res = safeParse(MatchSchema, strong);
    expect(res.ok).toBe(true);
  });
});

describe('ResumeObject', () => {
  const minimal = {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    summary: 'Engineer',
    experience: [
      {
        company: 'Analytical Engines',
        title: 'Engineer',
        start: '2021-03',
        end: 'Present',
        bullets: ['Built the first algorithm'],
      },
    ],
  };

  it('parses a minimal valid resume object', () => {
    const resume = parse(ResumeObjectSchema, minimal);
    expect(resume.experience[0].tech).toEqual([]); // default applied
    expect(resume.certifications).toEqual([]);
  });

  it('parses when the resume carried no email rather than forcing one', () => {
    // Text extraction routinely loses the email (PDF header, hyperlink,
    // graphic). Requiring it would make the writer invent an address or fail
    // every repair attempt at full model cost.
    const res = safeParse(ResumeObjectSchema, { ...minimal, contact: {} });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.contact.email).toBeUndefined();
  });

  it('rejects an experience entry without a company', () => {
    const bad = {
      ...minimal,
      experience: [{ ...minimal.experience[0], company: undefined }],
    };
    const res = safeParse(ResumeObjectSchema, bad);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.issues.some((i) => i.path.includes('company'))).toBe(
        true,
      );
    }
  });

  it('parses a resume stored before the supporting sections existed', () => {
    // Four defaulted arrays, so nothing is migrated.
    const resume = parse(ResumeObjectSchema, minimal);
    expect(resume.achievements).toEqual([]);
    expect(resume.courses).toEqual([]);
    expect(resume.passions).toEqual([]);
    expect(resume.languages).toEqual([]);
  });

  it('refuses an achievement described as a list', () => {
    // No reference draws bullets here, so the record cannot express them.
    const res = safeParse(ResumeObjectSchema, {
      ...minimal,
      achievements: [{ title: 'Grant', description: ['a', 'b'] }],
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.issues.some((i) => i.path.includes('description'))).toBe(
        true,
      );
    }
  });

  it('refuses a language level off the five-step scale', () => {
    const res = safeParse(ResumeObjectSchema, {
      ...minimal,
      languages: [{ name: 'Spanish', level: 'C1' }],
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.issues.some((i) => i.path.includes('level'))).toBe(true);
    }
  });

  it('composes into a TailoredResume with audit trail', () => {
    const result = parse(TailoredResumeSchema, {
      resume_object: minimal,
      changes: ['reframed lead bullet for kubernetes'],
      answer_placements: [],
      still_missing: ['terraform'],
    });
    expect(result.still_missing).toContain('terraform');
  });

  it('reads a stored result carrying fields a later release added', () => {
    // A rollback runs this release against documents the next one wrote
    // (`release-versioning`, #120): an unknown field is dropped, not refused.
    const stored = parse(TailoredResumeSchema, {
      resume_object: {
        ...minimal,
        added_later: true,
        experience: [{ ...minimal.experience[0], added_later: 1 }],
      },
      changes: [],
      answer_placements: [],
      still_missing: [],
      added_later: 'x',
    });
    expect(stored.resume_object.name).toBe('Ada Lovelace');
    expect(stored).not.toHaveProperty('added_later');
  });

  it('gives the writer no way to express a candidate-only section', () => {
    // A section the pipeline cannot express is a section it cannot invent —
    // and the omission is what keeps the provider's JSON Schema unchanged, so
    // these fields cost no tokens.
    const shape = TailoredResumeSchema.shape.resume_object.shape;
    for (const field of CANDIDATE_ONLY_FIELDS) {
      expect(shape).not.toHaveProperty(field);
    }
  });

  it('widens a writer resume with every candidate-only field empty', () => {
    const written = parse(TailoredResumeSchema, {
      resume_object: minimal,
      changes: [],
      answer_placements: [],
      still_missing: [],
    }).resume_object;
    const full = asResumeObject(written);
    for (const field of CANDIDATE_ONLY_FIELDS) {
      // Empty, whichever shape the field is: the lists start empty and
      // `section_headings` starts with no section renamed.
      expect(full[field], field).toEqual(
        field === 'section_headings' ? {} : [],
      );
    }
  });
});

describe('summarizeJob (job projection for the run response)', () => {
  const spec = (keywordSets: string[][]): JobSpec =>
    parse(JobSpecSchema, {
      title: 'Site Reliability Engineer',
      company: 'Acme',
      seniority: 'senior',
      requirements: keywordSets.map((keywords, i) => ({
        id: `req-${i}`,
        text: `requirement ${i}`,
        priority: 'must_have',
        keywords,
      })),
    });

  it('carries the spec heading through unchanged', () => {
    const summary = summarizeJob(spec([['Kubernetes']]));
    expect(summary.title).toBe('Site Reliability Engineer');
    expect(summary.company).toBe('Acme');
    expect(summary.seniority).toBe('senior');
  });

  it('de-duplicates keywords case-insensitively, keeping the first spelling', () => {
    const summary = summarizeJob(
      spec([
        ['Kubernetes', 'Terraform'],
        ['kubernetes', ' TERRAFORM '],
        ['Go'],
      ]),
    );
    expect(summary.keywords).toEqual(['Kubernetes', 'Terraform', 'Go']);
  });

  it('caps the keyword list so the panel cannot be flooded', () => {
    const many = Array.from({ length: 20 }, (_, i) => [`kw-${i}`]);
    expect(summarizeJob(spec(many)).keywords).toHaveLength(8);
  });
});

describe('requirementsOf (the analysis the wizard shows)', () => {
  const spec = parse(JobSpecSchema, {
    title: 'Data Engineer',
    company: 'Acme',
    seniority: 'senior',
    requirements: [
      {
        id: 'sql',
        text: 'Advanced SQL',
        priority: 'must_have',
        keywords: ['SQL'],
      },
      {
        id: 'dbt',
        text: 'dbt models',
        priority: 'nice_to_have',
        keywords: ['dbt'],
      },
      {
        id: 'go',
        text: 'Go services',
        priority: 'must_have',
        keywords: ['Go'],
      },
    ],
  });
  const gap = parse(GapReportSchema, {
    match_score: 61,
    verdict: 'Strong on SQL.',
    matches: [
      {
        requirement_id: 'sql',
        evidence: 'strong',
        resume_proof: 'Wrote the SQL that runs payroll at Initech',
      },
      { requirement_id: 'dbt', evidence: 'partial', question: 'How much dbt?' },
    ],
  });

  it('lists every requirement in order with its evidence', () => {
    expect(
      requirementsOf(spec, gap).map((r) => [r.id, r.priority, r.evidence]),
    ).toEqual([
      ['sql', 'must_have', 'strong'],
      ['dbt', 'nice_to_have', 'partial'],
      ['go', 'must_have', 'none'],
    ]);
  });

  it('never carries the résumé text the report quotes as proof', () => {
    expect(JSON.stringify(requirementsOf(spec, gap))).not.toContain('Initech');
  });
});
