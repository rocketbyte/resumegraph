import { JobSpecSchema, RequirementSchema, type JobSpec } from './job.js';
import { summarizeJob } from './runs-contract.js';
import { GapReportSchema, MatchSchema } from './gap.js';
import { ResumeObjectSchema } from './resume.js';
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

  it('composes into a TailoredResume with audit trail', () => {
    const result = parse(TailoredResumeSchema, {
      resume_object: minimal,
      changes: ['reframed lead bullet for kubernetes'],
      answer_placements: [],
      still_missing: ['terraform'],
    });
    expect(result.still_missing).toContain('terraform');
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
