import type { TemplatePreview } from './types.js';

/**
 * A URL segment from a candidate's role: "Registered Nurse · Critical Care"
 * becomes `registered-nurse`, "Diseñador UX" becomes `disenador-ux`. The role
 * is what someone searches for, so it is what the example page is called.
 */
export function exampleSlug(preview: TemplatePreview): string {
  return (preview.role.split('·')[0] ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
