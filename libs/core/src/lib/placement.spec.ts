import { roleKey, type AnswerAttribution } from './attribution.js';
import { describeViolations, placementViolations } from './placement.js';
import type { Experience, ResumeObject } from '@resumekit/schema';

const role = (over: Partial<Experience> = {}): Experience => ({
  company: 'Acme Corp',
  title: 'Senior Engineer',
  start: '2021-03',
  end: 'Present',
  bullets: ['Ran the platform'],
  tech: [],
  ...over,
});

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

const acme = role();
const globex = role({ company: 'Globex', title: 'Engineer', end: '2021-02' });
const grounding = resume([acme, globex]);

const atRoles = (...entries: Experience[]): AnswerAttribution => ({
  kind: 'roles',
  role_keys: entries.map(roleKey),
});

const attributions = (
  entries: Record<string, AnswerAttribution | undefined>,
): Map<string, AnswerAttribution | undefined> =>
  new Map(Object.entries(entries));

describe('placementViolations', () => {
  it('accepts a bullet under the role the candidate named', () => {
    expect(
      placementViolations(
        grounding,
        [{ entry_index: 0, requirement_ids: ['terraform'] }],
        attributions({ terraform: atRoles(acme) }),
        grounding,
      ),
    ).toEqual([]);
  });

  it('rejects a bullet under a role the candidate did not name', () => {
    // The failure this whole feature exists for: experience from Acme filed
    // under Globex, which a reference check catches and the record keeps.
    expect(
      placementViolations(
        grounding,
        [{ entry_index: 1, requirement_ids: ['terraform'] }],
        attributions({ terraform: atRoles(acme) }),
        grounding,
      ),
    ).toEqual([
      { entry_index: 1, requirement_id: 'terraform', problem: 'wrong_role' },
    ]);
  });

  it('accepts a bullet at any of several named roles', () => {
    const both = attributions({ terraform: atRoles(acme, globex) });
    for (const entry_index of [0, 1]) {
      expect(
        placementViolations(
          grounding,
          [{ entry_index, requirement_ids: ['terraform'] }],
          both,
          grounding,
        ),
      ).toEqual([]);
    }
  });

  it.each([['outside_work'], ['role_not_in_record'], ['general']] as const)(
    'refuses to let a %s answer become a bullet under any employer',
    (kind) => {
      expect(
        placementViolations(
          grounding,
          [{ entry_index: 0, requirement_ids: ['spanish'] }],
          attributions({ spanish: { kind } }),
          grounding,
        ),
      ).toEqual([
        { entry_index: 0, requirement_id: 'spanish', problem: 'not_placeable' },
      ]);
    },
  );

  it('refuses to place an answer nobody was asked to attribute', () => {
    expect(
      placementViolations(
        grounding,
        [{ entry_index: 0, requirement_ids: ['terraform'] }],
        attributions({ terraform: undefined }),
        grounding,
      ),
    ).toEqual([
      { entry_index: 0, requirement_id: 'terraform', problem: 'not_placeable' },
    ]);
  });

  it('rejects a citation of an answer that was never given', () => {
    expect(
      placementViolations(
        grounding,
        [{ entry_index: 0, requirement_ids: ['invented'] }],
        attributions({ terraform: atRoles(acme) }),
        grounding,
      ),
    ).toEqual([
      {
        entry_index: 0,
        requirement_id: 'invented',
        problem: 'unknown_requirement',
      },
    ]);
  });

  it('rejects a citation on an entry the output does not have', () => {
    expect(
      placementViolations(
        grounding,
        [{ entry_index: 7, requirement_ids: ['terraform'] }],
        attributions({ terraform: atRoles(acme) }),
        grounding,
      ),
    ).toEqual([
      { entry_index: 7, requirement_id: 'terraform', problem: 'unknown_entry' },
    ]);
  });

  it('tolerates the writer reformatting a title it should not have touched', () => {
    // Cosmetic drift must not become a repair storm at writer prices (#11);
    // the employer is the part of the claim that matters.
    const reworded = resume([
      role({ title: 'Senior Software Engineer' }),
      globex,
    ]);
    expect(
      placementViolations(
        reworded,
        [{ entry_index: 0, requirement_ids: ['terraform'] }],
        attributions({ terraform: atRoles(acme) }),
        grounding,
      ),
    ).toEqual([]);
  });

  it('still catches the wrong employer when a title drifted', () => {
    const reworded = resume([
      globex,
      role({ company: 'Initech', title: 'Staff Engineer' }),
    ]);
    expect(
      placementViolations(
        reworded,
        [{ entry_index: 1, requirement_ids: ['terraform'] }],
        attributions({ terraform: atRoles(acme) }),
        grounding,
      ),
    ).toHaveLength(1);
  });

  it('says nothing when the writer declared no placements', () => {
    expect(
      placementViolations(
        grounding,
        [],
        attributions({ terraform: atRoles(acme) }),
        grounding,
      ),
    ).toEqual([]);
  });
});

describe('describeViolations', () => {
  it('names identifiers and the rule, never the content', () => {
    const message = describeViolations([
      { entry_index: 1, requirement_id: 'terraform', problem: 'wrong_role' },
    ]);
    expect(message).toContain('experience[1]');
    expect(message).toContain('terraform');
    // A repair message goes back to the model and onto a span. No PII.
    for (const leak of ['Acme', 'Globex', 'Ada', 'Ran the platform']) {
      expect(message).not.toContain(leak);
    }
  });
});
