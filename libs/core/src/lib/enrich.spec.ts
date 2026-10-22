import { roleKey, type AnswerAttribution } from './attribution.js';
import { applyEnrichment, harvestAnswerBullets } from './enrich.js';
import type { CareerProfile, ProfileSource } from './career-profile.js';
import type { Experience, ResumeObject } from '@resumekit/schema';
import type { AnswerPlacement } from './tailoring.js';

const acme: Experience = {
  company: 'Acme Corp',
  title: 'Senior Engineer',
  start: '2021-03',
  end: 'Present',
  bullets: ['Ran the deployment platform'],
  tech: [],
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

const record = (experience: Experience[] = [acme, globex]): CareerProfile => ({
  owner_id: 'owner-1',
  version: 1,
  resume: resume(experience),
  sources: [],
  provenance: [],
  evidence: [],
  created_at: '2026-08-02T00:00:00.000Z',
  updated_at: '2026-08-02T00:00:00.000Z',
});

const source = (ref = 'run-1'): ProfileSource => ({
  id: 'src-1',
  kind: 'run',
  label: 'Senior SRE',
  ref,
  added_at: '2026-08-02T00:00:00.000Z',
});

const TERRAFORM = 'Provisioned 60 Terraform modules across three AWS accounts';

/** The writer's output: the record's roles, with a new bullet on one of them. */
function tailored(at: number, bullet = TERRAFORM) {
  const experience = record().resume.experience.map((e, i) =>
    i === at ? { ...e, bullets: [...e.bullets, bullet] } : e,
  );
  const placements: AnswerPlacement[] = [
    {
      entry_index: at,
      bullet_index: experience[at].bullets.length - 1,
      requirement_ids: ['terraform'],
    },
  ];
  return { out: resume(experience), placements };
}

const atRole = (...roles: Experience[]): AnswerAttribution => ({
  kind: 'roles',
  role_keys: roles.map(roleKey),
});

const attrs = (a: Record<string, AnswerAttribution | undefined>) =>
  new Map(Object.entries(a));

describe('harvestAnswerBullets', () => {
  const grounding = resume([acme, globex]);

  it('takes the writer’s own sentence, at the role the candidate named', () => {
    const { out, placements } = tailored(0);
    expect(
      harvestAnswerBullets(
        out,
        placements,
        attrs({ terraform: atRole(acme) }),
        grounding,
      ),
    ).toEqual([
      {
        role_key: roleKey(acme),
        bullet: TERRAFORM,
        requirement_id: 'terraform',
      },
    ]);
  });

  it('resolves to the role the writer actually used, not the first ticked', () => {
    // Attributed to both; written into Globex. It belongs to Globex — stating
    // one piece of work at two employers would be a claim nobody made.
    const { out, placements } = tailored(1);
    const harvest = harvestAnswerBullets(
      out,
      placements,
      attrs({ terraform: atRole(acme, globex) }),
      grounding,
    );
    expect(harvest).toHaveLength(1);
    expect(harvest[0].role_key).toBe(roleKey(globex));
  });

  it.each([['outside_work'], ['general'], ['role_not_in_record']] as const)(
    'harvests nothing from a %s answer',
    (kind) => {
      const { out, placements } = tailored(0);
      expect(
        harvestAnswerBullets(
          out,
          placements,
          attrs({ terraform: { kind } }),
          grounding,
        ),
      ).toEqual([]);
    },
  );

  it('harvests nothing when nobody was asked', () => {
    const { out, placements } = tailored(0);
    expect(
      harvestAnswerBullets(
        out,
        placements,
        attrs({ terraform: undefined }),
        grounding,
      ),
    ).toEqual([]);
  });

  it('harvests nothing from a run that never recorded which bullet', () => {
    // Older runs carry no `bullet_index`. Guessing would be inventing.
    const { out } = tailored(0);
    expect(
      harvestAnswerBullets(
        out,
        [{ entry_index: 0, requirement_ids: ['terraform'] }],
        attrs({ terraform: atRole(acme) }),
        grounding,
      ),
    ).toEqual([]);
  });
});

describe('applyEnrichment', () => {
  const grounding = resume([acme, globex]);
  const harvestFor = (at: number, bullet = TERRAFORM) => {
    const { out, placements } = tailored(at, bullet);
    return harvestAnswerBullets(
      out,
      placements,
      attrs({ terraform: atRole(at === 0 ? acme : globex) }),
      grounding,
    );
  };

  it('adds the bullet to the named role and nowhere else', () => {
    const { profile, added } = applyEnrichment(
      record(),
      harvestFor(0),
      source(),
    );

    expect(added).toHaveLength(1);
    expect(profile.resume.experience[0].bullets).toContain(TERRAFORM);
    expect(profile.resume.experience[1].bullets).not.toContain(TERRAFORM);
  });

  it('records the run it came from, once', () => {
    const { profile } = applyEnrichment(record(), harvestFor(0), source());
    expect(profile.sources.map((s) => s.ref)).toEqual(['run-1']);
    expect(
      profile.provenance.find((p) => p.path === 'experience.0')?.source_ids,
    ).toEqual(['src-1']);
  });

  it('refuses a bullet the role already states', () => {
    const already = record([
      { ...acme, bullets: [...acme.bullets, TERRAFORM] },
      globex,
    ]);
    const { profile, added, duplicates } = applyEnrichment(
      already,
      harvestFor(0),
      source(),
    );

    expect(added).toEqual([]);
    expect(duplicates).toHaveLength(1);
    expect(profile).toBe(already); // untouched, not rebuilt
  });

  it('applying twice equals applying once', () => {
    const harvest = harvestFor(0);
    const once = applyEnrichment(record(), harvest, source()).profile;
    const twice = applyEnrichment(once, harvest, source()).profile;

    expect(twice.resume.experience[0].bullets).toEqual(
      once.resume.experience[0].bullets,
    );
    expect(twice.sources).toHaveLength(1);
  });

  it('reports a bullet whose role the record no longer holds', () => {
    // The owner renamed the employer; the attribution no longer resolves. It is
    // reported as unplaced, never re-homed to whatever now sits in that slot.
    const moved = record([{ ...acme, company: 'Initech' }, globex]);
    const { profile, added, unplaced } = applyEnrichment(
      moved,
      harvestFor(0),
      source(),
    );

    expect(added).toEqual([]);
    expect(unplaced).toHaveLength(1);
    expect(profile.resume.experience[0].bullets).not.toContain(TERRAFORM);
  });

  it('lets two employers carry the same sentence', () => {
    // Scoped to one role on purpose: comparing across the record would silently
    // drop honest, identical work done at two places.
    const first = applyEnrichment(record(), harvestFor(0), source('run-1'));
    const second = applyEnrichment(
      first.profile,
      harvestFor(1),
      source('run-2'),
    );

    expect(second.added).toHaveLength(1);
    expect(second.profile.resume.experience[0].bullets).toContain(TERRAFORM);
    expect(second.profile.resume.experience[1].bullets).toContain(TERRAFORM);
  });

  it('adds nothing to the record that was not in an input', () => {
    const before = record();
    const harvest = harvestFor(0);
    const { profile } = applyEnrichment(before, harvest, source());

    const inputs = new Set([
      ...before.resume.experience.flatMap((e) => e.bullets),
      ...harvest.map((h) => h.bullet),
    ]);
    for (const bullet of profile.resume.experience.flatMap((e) => e.bullets)) {
      expect(inputs.has(bullet)).toBe(true);
    }
  });

  it('leaves the record alone when there is nothing to add', () => {
    const before = record();
    const { profile, added } = applyEnrichment(before, [], source());
    expect(added).toEqual([]);
    expect(profile).toBe(before);
  });
});
