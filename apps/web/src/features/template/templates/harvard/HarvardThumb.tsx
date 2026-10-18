import { THUMB } from '../../thumbStyles.js';

/**
 * Harvard, at chooser scale.
 *
 * A drawing of the template's SHAPE, not a rendering of anybody's resume: a
 * centred name block over a centred contact line, then section headings each
 * underlined by a full-width rule, in one column. The single column is the
 * template's whole claim, so it is the thing the picture has to make obvious.
 *
 * Kept beside `harvard.css` because it depicts what that file decides. A
 * miniature stored with the chooser instead is one the next person to restyle
 * the document has no reason to open.
 */
export function HarvardThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] items-center py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[38%] h-[2px] rounded-[1px] bg-(--t-grey)" />

        <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-full h-[1px] bg-(--t-grey)" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />

        <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-full h-[1px] bg-(--t-grey)" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
      </span>
    </span>
  );
}
