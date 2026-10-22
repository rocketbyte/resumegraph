import {
  requirementCoverage,
  requirementOutcomes,
  scoreAfterTailoring,
} from './match-score.js';
import type { GapReport } from './gap.js';
import type { JobSpec } from './job.js';

/** A job spec of `n` requirements, alternating priority unless told otherwise. */
function spec(
  reqs: {
    id: string;
    priority?: 'must_have' | 'nice_to_have';
    text?: string;
  }[],
): JobSpec {
  return {
    title: 'Staff SRE',
    company: 'Acme',
    seniority: 'staff',
    requirements: reqs.map((r) => ({
      id: r.id,
      text: r.text ?? `Requirement ${r.id}`,
      priority: r.priority ?? 'must_have',
      keywords: [r.id],
    })),
    role_profile: { field: '', success_measures: [] },
  };
}

function report(
  match_score: number,
  matches: { id: string; evidence: 'strong' | 'partial' | 'none' }[],
): GapReport {
  return {
    match_score,
    verdict: 'A verdict.',
    matches: matches.map((m) => ({
      requirement_id: m.id,
      evidence: m.evidence,
      resume_proof: '',
      question: m.evidence === 'strong' ? '' : `What about ${m.id}?`,
    })),
    roles: [],
  };
}

const answersFor = (...ids: string[]) =>
  ids.map((requirement_id) => ({ requirement_id, answer: 'I did that.' }));

describe('scoreAfterTailoring', () => {
  it('rises when the interview closed the gaps', () => {
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'a' }, { id: 'b' }, { id: 'c' }]),
      gapReport: report(50, [
        { id: 'a', evidence: 'strong' },
        { id: 'b', evidence: 'partial' },
        { id: 'c', evidence: 'none' },
      ]),
      answers: answersFor('b', 'c'),
      stillMissing: [],
    });
    expect(after).toBeGreaterThan(50);
  });

  it('reaches a full match when every weak requirement closes', () => {
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'a' }, { id: 'b' }]),
      gapReport: report(40, [
        { id: 'a', evidence: 'none' },
        { id: 'b', evidence: 'partial' },
      ]),
      answers: answersFor('a', 'b'),
      stillMissing: [],
    });
    expect(after).toBe(100);
  });

  it('earns nothing when nothing was answered', () => {
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'a' }, { id: 'b' }]),
      gapReport: report(55, [
        { id: 'a', evidence: 'none' },
        { id: 'b', evidence: 'partial' },
      ]),
      answers: [],
      stillMissing: [],
    });
    expect(after).toBe(55);
  });

  it('earns nothing for an answer the writer could not ground', () => {
    // Answered, but the writer put it in still_missing rather than inventing
    // experience — which is the product working, not the candidate gaining.
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'kubernetes-scale' }]),
      gapReport: report(60, [{ id: 'kubernetes-scale', evidence: 'none' }]),
      answers: answersFor('kubernetes-scale'),
      stillMissing: ['kubernetes-scale: no concrete scale given'],
    });
    expect(after).toBe(60);
  });

  it('recognizes a still_missing entry written as the requirement text', () => {
    // The writer emits free text, not ids — see the module's note on why the
    // match is loose rather than the schema strict.
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'tf-iac', text: 'Terraform at scale' }]),
      gapReport: report(60, [{ id: 'tf-iac', evidence: 'partial' }]),
      answers: answersFor('tf-iac'),
      stillMissing: ['Could not evidence Terraform at scale.'],
    });
    expect(after).toBe(60);
  });

  it('recognizes a still_missing entry that names only a keyword', () => {
    /* The writer's own words: neither the id nor the requirement's text. Read
       as closed, every answered gap scored and a run reached 100%. */
    const jobSpec = spec([
      { id: 'terraform-iac', text: 'Use Terraform for infrastructure as code' },
    ]);
    jobSpec.requirements[0].keywords = ['Terraform'];
    const after = scoreAfterTailoring({
      jobSpec,
      gapReport: report(52, [{ id: 'terraform-iac', evidence: 'none' }]),
      answers: answersFor('terraform-iac'),
      stillMissing: ['Terraform — the answer was not tied to an employer'],
    });
    expect(after).toBe(52);
  });

  it('credits an answer only when its keywords reached the tailored résumé', () => {
    const input = {
      jobSpec: spec([{ id: 'terraform' }]),
      gapReport: report(50, [{ id: 'terraform', evidence: 'none' }]),
      answers: answersFor('terraform'),
      stillMissing: [],
    };
    expect(
      scoreAfterTailoring({ ...input, tailoredText: 'Ran Kubernetes.' }),
    ).toBe(50);
    expect(
      scoreAfterTailoring({
        ...input,
        tailoredText: 'Provisioned the estate with Terraform.',
      }),
    ).toBe(100);
  });

  it('does not read a short id inside another word as reported missing', () => {
    // `go` inside "Google" and "good" is not the requirement `go`.
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'go', text: 'Production Go' }]),
      gapReport: report(40, [{ id: 'go', evidence: 'none' }]),
      answers: answersFor('go'),
      stillMissing: [
        'Google Cloud (GCP) in production',
        'A good on-call record',
      ],
    });
    expect(after).toBe(100);
  });

  it('counts a must_have for more than a nice_to_have', () => {
    // Asserted as a comparison, not against a magic number: the ratio is a
    // tunable judgement, the ordering is the invariant.
    const base = {
      jobSpec: spec([
        { id: 'must', priority: 'must_have' as const },
        { id: 'nice', priority: 'nice_to_have' as const },
      ]),
      gapReport: report(50, [
        { id: 'must', evidence: 'none' },
        { id: 'nice', evidence: 'none' },
      ]),
      stillMissing: [],
    };
    const closedMust = scoreAfterTailoring({
      ...base,
      answers: answersFor('must'),
    });
    const closedNice = scoreAfterTailoring({
      ...base,
      answers: answersFor('nice'),
    });
    expect(closedMust).toBeGreaterThan(closedNice);
  });

  it('never scores below the original resume', () => {
    for (const before of [0, 13, 50, 87, 100]) {
      const after = scoreAfterTailoring({
        jobSpec: spec([{ id: 'a' }, { id: 'b' }]),
        gapReport: report(before, [
          { id: 'a', evidence: 'none' },
          { id: 'b', evidence: 'partial' },
        ]),
        answers: [],
        stillMissing: ['a', 'b'],
      });
      expect(after).toBeGreaterThanOrEqual(before);
      expect(after).toBeLessThanOrEqual(100);
    }
  });

  it('cannot exceed the headroom the original left', () => {
    // A resume that already scored 90 can gain at most 10, however much the
    // interview added.
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'a' }]),
      gapReport: report(90, [{ id: 'a', evidence: 'none' }]),
      answers: answersFor('a'),
      stillMissing: [],
    });
    expect(after).toBe(100);
  });

  it('leaves a run with no weak requirements unchanged', () => {
    // The division guard: no weak weight, so no headroom to divide.
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'a' }, { id: 'b' }]),
      gapReport: report(95, [
        { id: 'a', evidence: 'strong' },
        { id: 'b', evidence: 'strong' },
      ]),
      answers: [],
      stillMissing: [],
    });
    expect(after).toBe(95);
  });

  it('handles an empty job spec and an empty gap report', () => {
    expect(
      scoreAfterTailoring({
        jobSpec: spec([]),
        gapReport: report(0, []),
        answers: [],
        stillMissing: [],
      }),
    ).toBe(0);
  });

  it('ignores a blank answer', () => {
    // Skipping a question is not closing a gap.
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'a' }]),
      gapReport: report(50, [{ id: 'a', evidence: 'none' }]),
      answers: [{ requirement_id: 'a', answer: '   ' }],
      stillMissing: [],
    });
    expect(after).toBe(50);
  });

  it('survives a gap report whose matches do not line up with the spec', () => {
    // A match for a requirement the spec does not contain still counts as weak,
    // at the lower weight — it must not throw, and it must not be silently free.
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'a' }]),
      gapReport: report(50, [
        { id: 'a', evidence: 'none' },
        { id: 'ghost', evidence: 'none' },
      ]),
      answers: answersFor('a', 'ghost'),
      stillMissing: [],
    });
    expect(after).toBe(100);
  });

  it('reads no resume text or answer content', () => {
    /*
     * The PII property, asserted rather than asserted-in-a-comment: the score is
     * a function of WHICH requirements were answered, never of what was said. Two
     * runs whose answers differ only in wording must score identically.
     */
    const base = {
      jobSpec: spec([{ id: 'a' }, { id: 'b' }]),
      gapReport: report(50, [
        { id: 'a', evidence: 'none' },
        { id: 'b', evidence: 'partial' },
      ]),
      stillMissing: [] as string[],
    };
    const terse = scoreAfterTailoring({
      ...base,
      answers: [
        { requirement_id: 'a', answer: 'yes' },
        { requirement_id: 'b', answer: 'yes' },
      ],
    });
    const detailed = scoreAfterTailoring({
      ...base,
      answers: [
        {
          requirement_id: 'a',
          answer:
            'At Initech I ran a 40-node cluster serving 2M requests/day at 99.98% uptime.',
        },
        {
          requirement_id: 'b',
          answer: 'I led the migration for six engineers.',
        },
      ],
    });
    expect(terse).toBe(detailed);
  });

  it('rounds to a whole number', () => {
    const after = scoreAfterTailoring({
      jobSpec: spec([{ id: 'a' }, { id: 'b' }, { id: 'c' }]),
      gapReport: report(37, [
        { id: 'a', evidence: 'none' },
        { id: 'b', evidence: 'none' },
        { id: 'c', evidence: 'none' },
      ]),
      answers: answersFor('a'),
      stillMissing: [],
    });
    expect(Number.isInteger(after)).toBe(true);
  });
});

describe('requirementCoverage', () => {
  const jobSpec = spec([{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]);
  const gapReport = report(50, [
    { id: 'a', evidence: 'strong' },
    { id: 'b', evidence: 'strong' },
    { id: 'c', evidence: 'partial' },
    { id: 'd', evidence: 'none' },
  ]);

  it('counts every requirement the audit scored as the denominator', () => {
    const { total } = requirementCoverage({
      jobSpec,
      gapReport,
      answers: [],
      stillMissing: [],
    });
    expect(total).toBe(4);
  });

  it('counts what the original already proved, before any interview', () => {
    const { evidenced } = requirementCoverage({
      jobSpec,
      gapReport,
      answers: [],
      stillMissing: [],
    });
    expect(evidenced).toBe(2);
  });

  it('adds the weak requirements the interview closed', () => {
    const { evidenced } = requirementCoverage({
      jobSpec,
      gapReport,
      answers: answersFor('c', 'd'),
      stillMissing: [],
    });
    expect(evidenced).toBe(4);
  });

  /*
   * The figure sits beside "gaps left", which comes from the SAME list. Counting
   * a requirement the writer reported it could not ground would have the card
   * claim a gap was closed and admit it was not, in two tiles ten pixels apart.
   */
  it('does not count what the writer reported it could not ground', () => {
    const { evidenced } = requirementCoverage({
      jobSpec,
      gapReport,
      answers: answersFor('c', 'd'),
      stillMissing: ['Requirement d'],
    });
    expect(evidenced).toBe(3);
  });

  it('does not count an answer left blank', () => {
    const { evidenced } = requirementCoverage({
      jobSpec,
      gapReport,
      answers: [{ requirement_id: 'c', answer: '   ' }],
      stillMissing: [],
    });
    expect(evidenced).toBe(2);
  });

  /*
   * The count and the score are two readings of one rule. If they could
   * disagree — full coverage beside a middling score — both become unreadable.
   */
  it('agrees with the score: everything covered is a full match', () => {
    const input = {
      jobSpec,
      gapReport,
      answers: answersFor('c', 'd'),
      stillMissing: [],
    };
    const { total, evidenced } = requirementCoverage(input);
    expect(evidenced).toBe(total);
    expect(scoreAfterTailoring(input)).toBe(100);
  });

  it('is empty rather than wrong when the audit scored nothing', () => {
    const { total, evidenced } = requirementCoverage({
      jobSpec: spec([]),
      gapReport: report(0, []),
      answers: [],
      stillMissing: [],
    });
    expect(total).toBe(0);
    expect(evidenced).toBe(0);
  });
});

describe('requirementOutcomes', () => {
  /*
   * The rule `requirementCoverage` used to hold privately, now named so the
   * marks drawn on a posting and the count printed beside the score cannot
   * come from two different readings of the same run.
   */
  const jobSpec = spec([
    { id: 'strong-one' },
    { id: 'closed-gap' },
    { id: 'refused-gap' },
    { id: 'unanswered' },
  ]);
  const gapReport = report(50, [
    { id: 'strong-one', evidence: 'strong' },
    { id: 'closed-gap', evidence: 'partial' },
    { id: 'refused-gap', evidence: 'none' },
    { id: 'unanswered', evidence: 'none' },
  ]);
  const answers = answersFor('closed-gap', 'refused-gap');
  const stillMissing = ['Requirement refused-gap'];

  const covered = (
    over: Partial<Parameters<typeof requirementOutcomes>[0]> = {},
  ) =>
    requirementOutcomes({
      jobSpec,
      gapReport,
      answers,
      stillMissing,
      ...over,
    })
      .filter((o) => o.covered)
      .map((o) => o.requirement_id);

  it('covers strong evidence and answered gaps the writer grounded', () => {
    expect(covered()).toEqual(['strong-one', 'closed-gap']);
  });

  it('does not cover a gap the writer still reported missing', () => {
    expect(covered()).not.toContain('refused-gap');
  });

  it('does not cover a gap nobody answered', () => {
    expect(covered()).not.toContain('unanswered');
  });

  it('credits only the original resume when nothing has been written yet', () => {
    /*
     * A run still awaiting answers has no `still_missing`, so the "answered and
     * not reported missing" clause would credit every answered requirement on
     * the strength of the question having been answered — the résumé taking
     * credit for work nothing has done. `tailored: false` is what stops that,
     * and it is why the dialog is safe to offer during an interview.
     */
    expect(covered({ stillMissing: [], tailored: false })).toEqual([
      'strong-one',
    ]);
  });

  it('reports one outcome per audited requirement, in the audit’s order', () => {
    expect(
      requirementOutcomes({ jobSpec, gapReport, answers, stillMissing }).map(
        (o) => o.requirement_id,
      ),
    ).toEqual(['strong-one', 'closed-gap', 'refused-gap', 'unanswered']);
  });

  it('carries the original audit’s evidence beside the tailored conclusion', () => {
    const outcomes = requirementOutcomes({
      jobSpec,
      gapReport,
      answers,
      stillMissing,
    });
    expect(outcomes.map((o) => o.evidence)).toEqual([
      'strong',
      'partial',
      'none',
      'none',
    ]);
  });

  it('keeps an outcome for an audited id the spec does not carry', () => {
    /*
     * The denominator already on screen is the audit's length, so an outcome
     * list built from the spec would be indexed from the other end. Such a
     * requirement simply has nothing to mark in the posting.
     */
    const outcomes = requirementOutcomes({
      jobSpec: spec([{ id: 'strong-one' }]),
      gapReport,
      answers,
      stillMissing,
    });
    expect(outcomes).toHaveLength(4);
    expect(outcomes[3].requirement).toBeUndefined();
  });

  it('agrees with requirementCoverage on the same run', () => {
    /*
     * The property the extraction exists for. A candidate can see both the
     * count and the marks; two rules would make both suspect.
     */
    const input = { jobSpec, gapReport, answers, stillMissing };
    const outcomes = requirementOutcomes(input);
    expect(requirementCoverage(input)).toEqual({
      total: outcomes.length,
      evidenced: outcomes.filter((o) => o.covered).length,
    });
  });
});
