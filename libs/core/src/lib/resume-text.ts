import { isUnfilled } from '@resumekit/schema';
import { asResumeObject, type ResumeObject } from '@resumekit/schema';
import type { TailoredResume } from './tailoring.js';
import { applyPresentation, type ResumePresentation } from '@resumekit/schema';

/**
 * Serialize a structured resume to ATS-paste-safe plain text: single column, no
 * tables or glyphs, clear section headers, quantified bullets preserved.
 *
 * Lives in the domain layer rather than beside its first caller because it has
 * two sides now. The browser uses it for the "take it away" affordance every
 * plan has; the server uses it to turn the candidate's career record into the
 * text a run is grounded in (`career-profile-core`, #39). A second copy would be
 * a second answer to "what does this resume say", and the two would drift.
 */
export function resumeObjectToText(r: ResumeObject): string {
  return renderText(r).text;
}

/** What the export left out, so the omission can be reported rather than hidden. */
export interface TextExport {
  text: string;
  /**
   * Entries omitted because the candidate had not filled them in — described
   * for a human ("an experience entry"), never quoted, because there is nothing
   * in them to quote.
   */
  omitted: string[];
}

/**
 * The text export, and what it declined to write.
 *
 * An entry the candidate added and never filled in holds placeholders, and a
 * placeholder is not a value: it exists so the field can say what belongs in it
 * while it is empty. Writing one out would ship an employer a job at an
 * organisation called "Employer". So an unfilled entry is omitted — and
 * REPORTED, in the same spirit as `still_missing[]`, because an export that
 * silently drops part of the document is its own kind of lie.
 */
export function renderText(r: ResumeObject): TextExport {
  const lines: string[] = [];
  const omitted: string[] = [];

  /** Keep what the candidate filled in; count what was left blank. */
  const filled = <T>(items: readonly T[], label: string): T[] => {
    const kept = items.filter((item) => !isUnfilled(item));
    const dropped = items.length - kept.length;
    if (dropped > 0) {
      omitted.push(`${dropped} unfilled ${label}${dropped === 1 ? '' : 's'}`);
    }
    return kept;
  };

  lines.push(r.name);
  if (r.headline) lines.push(r.headline);
  const contact = [r.contact.email, r.contact.location]
    .filter(Boolean)
    .join(' · ');
  if (contact) lines.push(contact);

  if (r.summary) {
    lines.push('', 'SUMMARY', r.summary);
  }

  const skills = filled(r.skills, 'skills group');
  if (skills.length > 0) {
    lines.push('', 'SKILLS');
    for (const g of skills)
      lines.push(`${g.category}: ${g.items.filter(Boolean).join(', ')}`);
  }

  const experience = filled(r.experience, 'experience entry');
  if (experience.length > 0) {
    lines.push('', 'EXPERIENCE');
    for (const exp of experience) {
      lines.push(
        '',
        /*
         * Place included, because this text is not only a download: tailoring
         * FROM THE CAREER RECORD serialises it here and feeds the result to the
         * pipeline (`POST /runs`). A field missing from this line is a field
         * `gap_analyst` and the writer never learn, so a role's location would
         * have been invisible to the one reader that acts on it.
         */
        `${[`${exp.title} — ${exp.company}`, exp.location]
          .filter(Boolean)
          .join(', ')} (${exp.start} – ${exp.end})`,
      );
      for (const b of exp.bullets.filter(Boolean)) lines.push(`- ${b}`);
    }
  }

  const education = filled(r.education, 'education entry');
  if (education.length > 0) {
    lines.push('', 'EDUCATION');
    for (const e of education) {
      /* Its place too, for the same reason — the same omission, one entry
         over. */
      lines.push([e.degree, e.school, e.location].filter(Boolean).join(', '));
    }
  }

  /*
   * The candidate's own sections, after the ones this format already knows —
   * the same order the templates draw them in, so the text export and the
   * document describe one résumé rather than two.
   *
   * Optional-chained: a writer résumé read straight out of storage has never
   * been through the schema that defaults this field, so it is genuinely
   * absent rather than empty.
   */
  for (const section of filled(r.custom_sections ?? [], 'section')) {
    const entries = filled(section.entries, 'entry');
    if (entries.length === 0) continue;
    lines.push('', section.heading.toUpperCase());
    for (const entry of entries) {
      lines.push([entry.title, entry.detail].filter(Boolean).join(' — '));
      for (const b of entry.bullets.filter(Boolean)) lines.push(`- ${b}`);
    }
  }

  return { text: lines.join('\n'), omitted };
}

/**
 * The plain text of a tailored resume, as the owner presents it.
 *
 * Serializes the **presented** resume when there is one (#29): a candidate who
 * corrected a bullet in the editor must not get the uncorrected wording back out
 * of the clipboard. With no presentation, this is the writer's output unchanged.
 */
export function resumeToText(
  resume: TailoredResume,
  presentation?: ResumePresentation,
): string {
  return resumeObjectToText(
    presentation
      ? applyPresentation(
          asResumeObject(resume.resume_object),
          presentation.edits,
        )
      : asResumeObject(resume.resume_object),
  );
}
