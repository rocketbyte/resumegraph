import {
  attributedRoles,
  findRole,
  isPlaceable,
  reconcileAttribution,
  roleKey,
  roleOptions,
  type AnswerAttribution,
} from './attribution.js';
import type { Experience, ResumeObject } from '@resumekit/schema';

const role = (over: Partial<Experience> = {}): Experience => ({
  company: 'Acme Corp',
  title: 'Senior Engineer',
  start: '2021-03',
  end: 'Present',
  bullets: [],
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

describe('roleKey', () => {
  it('survives how a human re-types an employer', () => {
    expect(roleKey(role({ company: 'Acme Corp.' }))).toBe(
      roleKey(role({ company: 'ACME  Corporation' })),
    );
  });

  it('keeps a promotion at one employer distinct', () => {
    expect(roleKey(role({ title: 'Senior Engineer' }))).not.toBe(
      roleKey(role({ title: 'Engineer' })),
    );
  });

  it('keeps two stints at one employer distinct', () => {
    expect(roleKey(role({ start: '2021-03', end: '2023-01' }))).not.toBe(
      roleKey(role({ start: '2024-06', end: 'Present' })),
    );
  });

  it('is stable when the role moves position in the record', () => {
    const acme = role();
    const before = resume([acme, role({ company: 'Globex' })]);
    const after = resume([role({ company: 'Initech' }), acme]);
    // The whole point: a new job prepended must not re-point an attribution.
    expect(findRole(before, roleKey(acme))).toEqual(
      findRole(after, roleKey(acme)),
    );
  });
});

describe('roleOptions', () => {
  it('offers every distinct role the record holds', () => {
    const options = roleOptions(
      resume([role(), role({ company: 'Globex', title: 'Engineer' })]),
    );
    expect(options.map((o) => o.company)).toEqual(['Acme Corp', 'Globex']);
    expect(new Set(options.map((o) => o.role_key)).size).toBe(2);
  });

  it('collapses entries the merge would call one role', () => {
    // Offering these separately would promise a distinction the merge does not keep.
    expect(
      roleOptions(
        resume([role({ company: 'Acme Corp' }), role({ company: 'ACME Inc' })]),
      ),
    ).toHaveLength(1);
  });

  it('is empty for a record with no experience', () => {
    expect(roleOptions(resume([]))).toEqual([]);
  });
});

describe('placeability', () => {
  it.each([
    [{ kind: 'outside_work' } as AnswerAttribution],
    [{ kind: 'role_not_in_record' } as AnswerAttribution],
    [{ kind: 'general' } as AnswerAttribution],
    [undefined],
  ])('refuses to place %o under an employer', (attribution) => {
    expect(isPlaceable(attribution)).toBe(false);
    expect(attributedRoles(attribution)).toEqual([]);
  });

  it('places an answer the candidate tied to a role', () => {
    const attribution: AnswerAttribution = {
      kind: 'roles',
      role_keys: [roleKey(role())],
    };
    expect(isPlaceable(attribution)).toBe(true);
    expect(attributedRoles(attribution)).toHaveLength(1);
  });
});

describe('reconcileAttribution', () => {
  const acme = roleKey(role());
  const globex = roleKey(role({ company: 'Globex' }));

  it('keeps the roles the record still holds', () => {
    const record = resume([role(), role({ company: 'Globex' })]);
    expect(
      reconcileAttribution(
        { kind: 'roles', role_keys: [acme, globex] },
        record,
      ),
    ).toEqual({ kind: 'roles', role_keys: [acme, globex] });
  });

  it('drops a role the record no longer holds', () => {
    expect(
      reconcileAttribution(
        { kind: 'roles', role_keys: [acme, globex] },
        resume([role()]),
      ),
    ).toEqual({ kind: 'roles', role_keys: [acme] });
  });

  it('degrades to unplaced rather than to a guess', () => {
    // A record edited out from under an attribution must never leave it
    // pointing at whatever now occupies that slot.
    expect(
      reconcileAttribution(
        { kind: 'roles', role_keys: [acme] },
        resume([role({ company: 'Initech' })]),
      ),
    ).toEqual({ kind: 'role_not_in_record' });
  });

  it('leaves the non-role kinds alone', () => {
    const record = resume([role()]);
    for (const kind of [
      'outside_work',
      'role_not_in_record',
      'general',
    ] as const) {
      expect(reconcileAttribution({ kind }, record)).toEqual({ kind });
    }
  });
});
