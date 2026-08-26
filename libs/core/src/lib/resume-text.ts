import { asResumeObject, type ResumeObject } from './resume.js';
import type { TailoredResume } from './tailoring.js';
import { applyPresentation, type ResumePresentation } from './template.js';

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
  const lines: string[] = [];

  lines.push(r.name);
  if (r.headline) lines.push(r.headline);
  const contact = [r.contact.email, r.contact.location]
    .filter(Boolean)
    .join(' · ');
  if (contact) lines.push(contact);

  if (r.summary) {
    lines.push('', 'SUMMARY', r.summary);
  }

  if (r.skills.length > 0) {
    lines.push('', 'SKILLS');
    for (const g of r.skills)
      lines.push(`${g.category}: ${g.items.join(', ')}`);
  }

  if (r.experience.length > 0) {
    lines.push('', 'EXPERIENCE');
    for (const exp of r.experience) {
      lines.push(
        '',
        `${exp.title} — ${exp.company} (${exp.start} – ${exp.end})`,
      );
      for (const b of exp.bullets) lines.push(`- ${b}`);
    }
  }

  if (r.education.length > 0) {
    lines.push('', 'EDUCATION');
    for (const e of r.education) {
      lines.push([e.degree, e.school].filter(Boolean).join(', '));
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
  for (const section of r.custom_sections ?? []) {
    if (section.entries.length === 0) continue;
    lines.push('', section.heading.toUpperCase());
    for (const entry of section.entries) {
      lines.push([entry.title, entry.detail].filter(Boolean).join(' — '));
      for (const b of entry.bullets) lines.push(`- ${b}`);
    }
  }

  return lines.join('\n');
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
