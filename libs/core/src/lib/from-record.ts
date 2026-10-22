import { normalizeUrl } from './merge.js';
import type { ResumeObject } from '@resumekit/schema';
import type { TailoredResume } from './tailoring.js';
import {
  DEFAULT_TEMPLATE_ID,
  ResumeEditsSchema,
  type ResumeEdits,
  type ResumePresentation,
} from '@resumekit/schema';

export interface CarriedFromRecord {
  /** The writer's resume, with the person's own details filled from the record. */
  result: TailoredResume;
  /**
   * The record's sections the writer cannot express, as the editor's own
   * additions. Empty when the record has none.
   */
  edits: ResumeEdits;
}

/**
 * Carry what a resume written FROM the career record should keep of it.
 *
 * The writer works from text and answers with a schema that deliberately has no
 * room for languages, achievements, courses, passions or custom sections — a
 * section the model cannot express is one it cannot invent. But when the
 * source IS the candidate's own record, those sections are not the model's to
 * invent: they are the candidate's, already written. So they are carried
 * across deterministically, after the writer, and nothing is composed:
 *
 * - **Who the person is** — name, email, phone, location, links — comes from the
 *   record. The writer may keep or drop a contact line; the record is the
 *   authority on how to reach the candidate, so what it holds fills what the
 *   writer left out, and a link it has is never lost.
 * - **Candidate-only sections** become the editor's own additions (`append`,
 *   `section`, and `set` for a renamed heading), so they appear on the page, in
 *   the preview and in the export exactly as ones typed in the editor would, and
 *   stay editable and removable.
 *
 * Tailoring stays the writer's: summary, headline, skills, experience and
 * education are what it rewrote toward the posting, and are left as written.
 */
export function carryFromRecord(
  record: ResumeObject,
  written: TailoredResume,
): CarriedFromRecord {
  const resume = written.resume_object;
  const contact = { ...resume.contact };
  for (const field of ['email', 'phone', 'location'] as const) {
    const value = record.contact[field]?.trim();
    if (value && !contact[field]?.trim())
      contact[field] = record.contact[field];
  }
  const known = new Set(resume.links.map((l) => normalizeUrl(l.url)));
  const links = [
    ...resume.links,
    ...record.links.filter((l) => !known.has(normalizeUrl(l.url))),
  ];

  const edits = candidateOnlyEdits(record);

  return {
    result: {
      ...written,
      resume_object: {
        ...resume,
        name: record.name.trim() ? record.name : resume.name,
        contact,
        links,
      },
    },
    edits,
  };
}

/**
 * A resume's candidate-only sections and renamed headings, as the editor's own
 * additions: `append` for achievements, courses, passions and languages,
 * `section` for custom sections, `set` for a renamed heading.
 *
 * The one place a full resume is expressed as a writer resume plus an overlay,
 * so carrying from the record and making a translation the main resume cannot
 * express the same sections two different ways.
 */
export function candidateOnlyEdits(resume: ResumeObject): ResumeEdits {
  const edits: ResumeEdits = [];
  const append = (
    section: 'achievements' | 'courses' | 'passions' | 'languages',
  ) =>
    resume[section].forEach((entry, i) =>
      edits.push({
        kind: 'append',
        ref: `record-${section}-${i}`,
        section,
        entry,
        author: 'candidate',
      }),
    );
  append('achievements');
  append('courses');
  append('passions');
  append('languages');
  resume.custom_sections.forEach((section, i) =>
    edits.push({
      kind: 'section',
      ref: `record-section-${i}`,
      heading: section.heading,
      entries: section.entries,
      author: 'candidate',
    }),
  );
  for (const [id, heading] of Object.entries(resume.section_headings)) {
    if (heading.trim()) {
      edits.push({
        kind: 'set',
        path: `section_headings.${id}`,
        value: heading,
      });
    }
  }
  return ResumeEditsSchema.parse(edits);
}

/**
 * A full resume as a run stores it: the writer's fields as the result, and
 * everything the writer cannot express as the presentation's edits.
 */
export function asRunDocument(
  resume: ResumeObject,
  written: TailoredResume,
): { result: TailoredResume; edits: ResumeEdits } {
  const {
    achievements: _a,
    courses: _c,
    passions: _p,
    languages: _l,
    custom_sections: _s,
    section_headings: _h,
    ...writerFields
  } = resume;
  return {
    result: { ...written, resume_object: writerFields },
    edits: candidateOnlyEdits(resume),
  };
}

/** A first presentation holding the carried sections, on the default template. */
export function presentationFromRecord(
  edits: ResumeEdits,
  now: Date,
): ResumePresentation {
  return {
    template_id: DEFAULT_TEMPLATE_ID,
    edits,
    updated_at: now.toISOString(),
  };
}
