import { createRequire } from 'node:module';
import type { ResumeObject, TemplateId } from '@cvgs/core';
import type { RenderStatic } from '@cvgs/resume-templates/static';
import type { TemplatePreview } from './types.js';

/**
 * A template's paper: the template itself, rendered at build time as a
 * picture (inert links, no headings, no editor attributes) and styled by the
 * templates' own stylesheet (`papers.css`).
 */
export function renderTemplatePaper(
  id: string,
  preview: TemplatePreview,
  language: string,
): string {
  return renderer()(id as TemplateId, toResume(preview), {
    language,
    picture: true,
  });
}

let loaded: RenderStatic | undefined;

/* Loaded on first use: Nx loads the Vite config, and so this module, before the renderer is built. */
function renderer(): RenderStatic {
  loaded ??= (
    createRequire(import.meta.url)('@cvgs/resume-templates/static') as {
      renderStatic: RenderStatic;
    }
  ).renderStatic;
  return loaded;
}

const SEP = ' · ';

/** "2018-05 — Present" → start and end. */
function span(dates: string): { start: string; end: string } {
  const [start = '', end = ''] = dates.split(/\s+—\s+/);
  return { start, end };
}

/** A preview record, in the shape the templates read. */
export function toResume(p: TemplatePreview): ResumeObject {
  const [email, phone, location] = p.contact.split(SEP);
  return {
    name: p.name,
    headline: p.role,
    contact: { email, phone, location },
    links: p.links.map((l) => ({ ...l })),
    summary: p.summary,
    experience: p.experience.map((e) => {
      const [company = e.org, place] = e.org.split(SEP);
      return {
        company,
        title: e.title,
        location: place,
        ...span(e.dates),
        bullets: [...e.bullets],
        tech: e.tech ? e.tech.split(/,\s*|\s·\s/) : [],
      };
    }),
    education: p.education.map((e) => ({
      school: e.school,
      degree: e.degree,
      field: e.field,
      ...span(e.dates),
    })),
    skills: p.skills.map((s) => ({
      category: s.group,
      items: s.items.split(SEP),
    })),
    certifications: [...p.certifications],
    custom_sections: p.custom.map((c, i) => ({
      id: `custom-${i}`,
      heading: c.heading,
      author: 'candidate',
      entries: c.entries.map((e) => ({
        title: e.title,
        detail: e.detail,
        bullets: [],
      })),
    })),
    section_headings: {},
    achievements: [],
    courses: [],
    passions: [],
    languages: [],
  } as unknown as ResumeObject;
}
