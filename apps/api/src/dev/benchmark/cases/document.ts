import type { ResumeObject } from '@resumegraph/core';

/**
 * How a made-up resume is laid out as text. Three, because the product reads
 * whatever a candidate uploads: its own export, a dense one-line style, and a
 * Spanish document.
 */
export type Layout = 'standard' | 'compact' | 'spanish';

const MONTHS: Record<Exclude<Layout, 'standard'>, string[]> = {
  compact: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),
  spanish:
    'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(
      ' ',
    ),
};

const HEADINGS = {
  standard: {
    summary: 'SUMMARY',
    experience: 'EXPERIENCE',
    education: 'EDUCATION',
    skills: 'SKILLS',
    certifications: 'CERTIFICATIONS',
  },
  compact: {
    summary: 'Profile',
    experience: 'Work History',
    education: 'Education',
    skills: 'Core Skills',
    certifications: 'Licenses & Certifications',
  },
  spanish: {
    summary: 'PERFIL',
    experience: 'EXPERIENCIA',
    education: 'FORMACIÓN',
    skills: 'COMPETENCIAS',
    certifications: 'CERTIFICACIONES',
  },
};

function printedDate(value: string, layout: Layout): string {
  if (value === 'Present') return layout === 'spanish' ? 'Actualidad' : value;
  const [year, month] = value.split('-');
  if (layout === 'standard' || !month) return value;
  return `${MONTHS[layout][Number(month) - 1]} ${year}`;
}

export function resumeDocument(resume: ResumeObject, layout: Layout): string {
  const heading = HEADINGS[layout];
  const bullet = layout === 'compact' ? '• ' : '- ';
  const dates = (r: { start?: string; end?: string }) =>
    [r.start, r.end]
      .filter((d): d is string => Boolean(d))
      .map((d) => printedDate(d, layout))
      .join(' – ');
  const { email, phone, location } = resume.contact;
  const section = (title: string, lines: string[]) =>
    lines.length > 0 ? ['', title, ...lines] : [];

  const skills = resume.skills.map(
    (g) => `${g.category}: ${g.items.join(', ')}`,
  );
  const experience = resume.experience.flatMap((role) => [
    layout === 'compact'
      ? `${role.company} | ${role.title} | ${dates(role)}`
      : `${role.title}, ${role.company} (${dates(role)})`,
    ...role.bullets.map((b) => bullet + b),
  ]);
  const education = resume.education.map((e) =>
    [e.degree, e.school, dates(e)].filter(Boolean).join(', '),
  );

  return [
    resume.name,
    ...(resume.headline ? [resume.headline] : []),
    [email, phone, location].filter(Boolean).join(' | '),
    ...section(heading.summary, resume.summary ? [resume.summary] : []),
    ...(layout === 'compact' ? section(heading.skills, skills) : []),
    ...section(heading.experience, experience),
    ...section(heading.education, education),
    ...(layout === 'compact' ? [] : section(heading.skills, skills)),
    ...section(heading.certifications, resume.certifications),
  ].join('\n');
}
