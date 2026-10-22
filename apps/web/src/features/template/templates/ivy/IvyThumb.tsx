import { THUMB } from '../../thumbStyles.js';

/**
 * Ivy League, at chooser scale.
 *
 * Harvard's neighbour in the catalog and its nearest rival in a 5rem picture,
 * so the miniature has to show the two things that differ: the heading is
 * CENTRED over its rule rather than sitting left of it, and each entry draws
 * its dates as a short mark out at the right margin.
 */
export function IvyThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] items-center py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[38%] h-[2px] rounded-[1px] bg-(--t-grey)" />
        <span className="w-[52%] h-[1px] rounded-[1px] bg-(--t-grey)" />

        <span className="self-center w-[26%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-full h-[1px] bg-(--t-ink)" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />

        <span className="self-center w-[26%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-full h-[1px] bg-(--t-ink)" />
        <span className="flex gap-[4px] items-center w-full">
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint) flex-1" />
          <span className="w-[18%] h-[2px] rounded-[1px] bg-(--t-grey) flex-none" />
        </span>
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
      </span>
    </span>
  );
}
