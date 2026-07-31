import {
  applyPresentation,
  type ResumePresentation,
  type TailoredResume,
} from '@cvgs/core';

/**
 * Serialize the structured resume to ATS-paste-safe plain text: single column,
 * no tables or glyphs, clear section headers, quantified bullets preserved.
 * This is the "take it away" affordance that every plan has.
 *
 * Serializes the **presented** resume when there is one (#29): a candidate who
 * corrected a bullet in the designer must not get the uncorrected wording back
 * out of the clipboard. With no presentation, this is the writer's output
 * unchanged — the behaviour every existing caller already had.
 */
export function resumeToText(
  resume: TailoredResume,
  presentation?: ResumePresentation,
): string {
  const r = presentation
    ? applyPresentation(resume.resume_object, presentation.edits)
    : resume.resume_object;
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

  return lines.join('\n');
}
