import { roleKey, type AnswerAttribution } from './attribution.js';
import {
  applyMergePlan,
  matchDeterministically,
  normalizeBullet,
} from './merge.js';
import { placementViolations } from './placement.js';
import type { Experience, ResumeObject } from '@resumekit/schema';
import type { AnswerPlacement } from './tailoring.js';

/**
 * The whole chain, end to end: the candidate names a role, the writer places the
 * bullet there, and the merge folds it into that same role of the career record.
 *
 * Each link is unit-tested on its own. This is the test for the property that
 * only exists when they are joined, and it is the property the feature was built
 * for — because the record has no TTL, so a bullet that lands under the wrong
 * employer here is a false claim about someone's working life that outlives
 * every run that could explain it.
 */

const acme: Experience = {
  company: 'Acme Corp',
  title: 'Senior Engineer',
  start: '2021-03',
  end: 'Present',
  bullets: ['Ran the deployment platform'],
  tech: ['Kubernetes'],
};
const globex: Experience = {
  company: 'Globex',
  title: 'Engineer',
  start: '2018-01',
  end: '2021-02',
  bullets: ['Built internal tooling'],
  tech: [],
};

const resume = (experience: Experience[]): ResumeObject => ({
  name: 'Ada Lovelace',
  contact: {},
  links: [],
  custom_sections: [],
  section_headings: {},
  achievements: [],
  courses: [],
  passions: [],
  languages: [],
  summary: '',
  skills: [],
  experience,
  education: [],
  certifications: [],
});

/** The career record: the true, accumulated history. */
const record = resume([acme, globex]);

const NEW_BULLET =
  'Provisioned the entire estate with Terraform, cutting setup from days to hours';

/**
 * What the writer produces: the record's roles, with the answer worked into one
 * of them. `at` is the entry it chose.
 */
function writerOutput(at: number): {
  tailored: ResumeObject;
  placements: AnswerPlacement[];
} {
  const experience = record.experience.map((entry, i) =>
    i === at ? { ...entry, bullets: [...entry.bullets, NEW_BULLET] } : entry,
  );
  return {
    tailored: resume(experience),
    placements: [{ entry_index: at, requirement_ids: ['terraform'] }],
  };
}

/** Where the bullet ended up in the record, by employer. */
function employerHolding(merged: ResumeObject, bullet: string): string[] {
  return merged.experience
    .filter((entry) =>
      entry.bullets.some((b) => normalizeBullet(b) === normalizeBullet(bullet)),
    )
    .map((entry) => entry.company);
}

/** Fold a tailored resume into the record the way `profile-ingestion` does. */
function foldIntoRecord(tailored: ResumeObject): ResumeObject {
  const { plan, residue } = matchDeterministically(record, tailored);
  // The roles are the record's own, so the rules settle everything: no model.
  expect(residue).toEqual([]);
  return applyMergePlan(record, tailored, plan).resume;
}

describe('an attributed answer reaches the right role of the record', () => {
  const atAcme: AnswerAttribution = {
    kind: 'roles',
    role_keys: [roleKey(acme)],
  };
  const attributions = new Map([['terraform', atAcme]]);

  it('lands under the employer the candidate named', () => {
    const { tailored, placements } = writerOutput(0);

    expect(
      placementViolations(tailored, placements, attributions, record),
    ).toEqual([]);
    expect(employerHolding(foldIntoRecord(tailored), NEW_BULLET)).toEqual([
      'Acme Corp',
    ]);
  });

  it('is caught before it can reach the wrong employer', () => {
    // The same answer, placed at Globex. Without the check this merges cleanly
    // and permanently — the record would then say Ada did Acme's work at Globex,
    // with provenance attesting a source supported it.
    const { tailored, placements } = writerOutput(1);

    expect(
      placementViolations(tailored, placements, attributions, record),
    ).toEqual([
      { entry_index: 1, requirement_id: 'terraform', problem: 'wrong_role' },
    ]);
    // Demonstrating the harm the rejection prevents, had it been persisted.
    expect(employerHolding(foldIntoRecord(tailored), NEW_BULLET)).toEqual([
      'Globex',
    ]);
  });

  it('does not duplicate the bullet when the same run is folded in twice', () => {
    const { tailored } = writerOutput(0);
    const once = foldIntoRecord(tailored);
    const { plan } = matchDeterministically(once, tailored);
    const twice = applyMergePlan(once, tailored, plan).resume;

    expect(
      twice.experience
        .flatMap((e) => e.bullets)
        .filter((b) => b === NEW_BULLET),
    ).toHaveLength(1);
  });

  it('adds nothing to the record that was not in the writer’s output', () => {
    const { tailored } = writerOutput(0);
    const merged = foldIntoRecord(tailored);

    const before = new Set(
      [...record.experience, ...tailored.experience].flatMap((e) => e.bullets),
    );
    for (const bullet of merged.experience.flatMap((e) => e.bullets)) {
      expect(before.has(bullet)).toBe(true);
    }
  });

  it('keeps the role identifiable after another job is prepended', () => {
    // The reason attribution is a natural key and not a position: changing jobs
    // must not silently re-point last month's answers at the new employer.
    const later = resume([
      { ...globex, company: 'Initech', start: '2026-01', end: 'Present' },
      acme,
      globex,
    ]);
    const stillAcme = later.experience.findIndex(
      (e) => roleKey(e) === roleKey(acme),
    );
    expect(stillAcme).toBe(1);
    expect(later.experience[stillAcme].company).toBe('Acme Corp');
  });
});
