import {
  applyPresentation,
  type ResumeEdits,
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

/**
 * The plain text for a run as the editor currently presents it.
 *
 * Pure, and separate from the download plumbing on purpose: the thing worth
 * guarding is that the file says what the document on screen says — the writer's
 * output with the candidate's edits applied — not that a Blob and an anchor were
 * created correctly.
 */
export function presentedResumeText(
  run: { result?: TailoredResume; presentation?: ResumePresentation },
  edits: ResumeEdits,
  templateId: string,
): string | null {
  if (!run.result) return null;
  return resumeToText(run.result, {
    template_id: (run.presentation?.template_id ??
      templateId) as ResumePresentation['template_id'],
    edits,
    updated_at: '',
  });
}

/** A filename a candidate will recognise in their downloads folder. */
export function resumeFileName(resume: TailoredResume, ext: string): string {
  const slug = resume.resume_object.name
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase();
  return `${slug || 'resume'}-resume.${ext}`;
}
