import type { TemplateId } from '@resumegraph/core';

/**
 * A picture of each template's first page, for the wizard's template picker
 * (#154): the template itself, rendered with a sample resume and photographed
 * by `tools/template-previews/render.mts`. Only URLs are imported here; the
 * images load when the picker shows them.
 */
const files = import.meta.glob<string>('./templates/*/preview.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

export const TEMPLATE_PREVIEWS: Partial<Record<TemplateId, string>> =
  Object.fromEntries(
    Object.entries(files).map(([path, url]) => [
      path.split('/').at(-2) as TemplateId,
      url,
    ]),
  );

/** The pictures' pixel size: US Letter, 8.5in × 11in. */
export const PREVIEW_SIZE = { width: 480, height: 621 } as const;
