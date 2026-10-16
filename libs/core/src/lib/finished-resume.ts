import { z } from 'zod';
import { isUnfilled } from '@resumekit/schema';
import {
  asResumeObject,
  CustomEntrySchema,
  DescribedEntrySchema,
  EducationSchema,
  ExperienceSchema,
  LanguageSchema,
  LinkSchema,
  ResumeObjectSchema,
  SkillGroupSchema,
  type ResumeObject,
} from '@resumekit/schema';
import type { TailoredResume } from './tailoring.js';
import {
  applyPresentation,
  withoutUnfilledAdditions,
  type ResumePresentation,
} from '@resumekit/schema';

/** The entries of a list that are complete: typed into, and valid on their own. */
function complete<T>(items: readonly unknown[], schema: z.ZodType<T>): T[] {
  const kept: T[] = [];
  for (const item of items) {
    if (isUnfilled(item)) continue;
    const parsed = schema.safeParse(item);
    if (parsed.success) kept.push(parsed.data);
  }
  return kept;
}

const filledStrings = (items: readonly string[]): string[] =>
  items.filter((s) => s.trim().length > 0);

/**
 * A presented resume with only what is FINISHED in it.
 *
 * The editor lets a candidate add an entry and fill it in later, so a presented
 * resume can hold an experience with no title yet, an empty bullet, a language
 * with no name. That is right on the page and wrong in a record another resume
 * will be written from: an unfinished entry is not something the candidate has
 * said. So it is left out — the same rule the export follows for placeholders —
 * rather than stored half-typed or refused whole.
 *
 * @throws when what remains is not a resume at all (no name).
 */
export function finishedResume(presented: ResumeObject): ResumeObject {
  const experience = complete(
    presented.experience.map((e) => ({
      ...e,
      bullets: filledStrings(e.bullets),
      tech: filledStrings(e.tech),
    })),
    ExperienceSchema,
  );
  const skills = complete(
    presented.skills.map((g) => ({ ...g, items: filledStrings(g.items) })),
    SkillGroupSchema,
  );
  const custom_sections = presented.custom_sections
    .map((section) => ({
      ...section,
      entries: complete(
        section.entries.map((e) => ({
          ...e,
          bullets: filledStrings(e.bullets),
        })),
        CustomEntrySchema,
      ),
    }))
    .filter((section) => section.heading.trim() && section.entries.length > 0);

  return ResumeObjectSchema.parse({
    ...presented,
    links: complete(presented.links, LinkSchema),
    experience,
    skills,
    education: complete(presented.education, EducationSchema),
    certifications: filledStrings(presented.certifications),
    achievements: complete(presented.achievements, DescribedEntrySchema),
    courses: complete(presented.courses, DescribedEntrySchema),
    passions: complete(presented.passions, DescribedEntrySchema),
    languages: complete(presented.languages, LanguageSchema),
    custom_sections,
  });
}

/**
 * A finished run's resume as its owner sees it: the writer's resume with every
 * edit the candidate made, finished entries only.
 *
 * What "this resume" means to anything that reads a run on the candidate's
 * behalf — adding it to the career record above all. The writer's
 * `result.resume_object` alone is the draft before the candidate touched it:
 * an email typed in, a language added, a section written would all be lost.
 */
export function shownResume(
  result: TailoredResume,
  presentation?: ResumePresentation,
): ResumeObject {
  const base = asResumeObject(result.resume_object);
  const presented = presentation
    ? applyPresentation(base, withoutUnfilledAdditions(presentation.edits))
    : base;
  return finishedResume(presented);
}
