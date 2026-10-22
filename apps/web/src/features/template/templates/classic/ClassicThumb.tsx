import { THUMB } from '../../thumbStyles.js';

/**
 * Classic, at chooser scale.
 *
 * The page has no band, no rule and no sidebar, so what the miniature has to
 * show is the one mark it does make: the accent line under each entry's role,
 * with the dates out at the right margin.
 */
export function ClassicThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] items-start py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink) self-start" />
        <span className="w-[38%] h-[2px] rounded-[1px] bg-(--t-grey) self-start" />

        <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />

        <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
        <span className="flex gap-[4px] items-center w-full">
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint) flex-1" />
          <span className="w-[18%] h-[2px] rounded-[1px] bg-(--t-grey) flex-none" />
        </span>
        <span className="w-[46%] h-[2px] rounded-[1px] bg-[#2fa36a] self-start" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
      </span>
    </span>
  );
}
