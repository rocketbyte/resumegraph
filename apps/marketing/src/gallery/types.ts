/*
 * Every section a template can draw, so a preview exercises the whole layout
 * rather than the three sections that happen to be easy. The shape mirrors
 * `ResumeObject` in `libs/core` — summary, links, experience with bullets and
 * tech, education, skills, certifications and a custom section — because a
 * preview that omits a section is a preview of a template that does not exist.
 */
export interface TemplatePreview {
  name: string;
  role: string;
  /** One line, the way a resume header carries it. */
  contact: string;
  links: readonly { label: string; url: string }[];
  summary: string;
  experience: readonly {
    title: string;
    org: string;
    dates: string;
    bullets: readonly string[];
    tech?: string;
  }[];
  education: readonly {
    degree: string;
    school: string;
    field?: string;
    dates: string;
  }[];
  /** Grouped, so the aside templates have something shaped to put in an aside. */
  skills: readonly { group: string; items: string }[];
  certifications: readonly string[];
  /** `custom_sections` — the escape hatch every template renders. */
  custom: readonly {
    heading: string;
    entries: readonly { title: string; detail: string }[];
  }[];
}
