/**
 * The product screens' file names. `/media/**` is served immutable for a year
 * (firebase.json), so a recaptured screen needs a new name or a returning
 * visitor keeps the old one: a recapture is a new `v` here. The capture script
 * (`tools/marketing-shots`) writes the files under these same names.
 *
 * No imports and only erasable syntax, so Node runs it directly from the script.
 */
export const SHOT_VERSIONS: Readonly<Record<string, number>> = { resume: 2 };

export function shotPath(name: string, lang: string): string {
  const v = SHOT_VERSIONS[name];
  return `/media/shot-${name}${v ? `-v${v}` : ''}-${lang}.webp`;
}

/**
 * The gallery's template pages, photographed by `tools/template-previews`
 * (`--site`). One version for the whole set, because the generator re-renders
 * every template at once after a resumekit upgrade: bump it when you do.
 */
export const TEMPLATE_IMAGES_VERSION = 4;

/** The image's own size: US Letter, photographed 640 pixels wide. */
export const TEMPLATE_IMAGE_SIZE = { width: 640, height: 828 } as const;

export function templateImagePath(id: string, lang: string): string {
  return `/media/templates/${id}-${lang}-v${TEMPLATE_IMAGES_VERSION}.webp`;
}
