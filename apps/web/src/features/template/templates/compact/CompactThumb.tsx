import { THUMB } from '../../thumbStyles.js';

/**
 * Compact, at chooser scale.
 *
 * Two columns with the wide one on the LEFT, and a rail of chips — the two
 * things that tell it from Meridian, whose rail carries keywords as lines, and
 * from Cobalt, whose narrow column is on the other side.
 */
export function CompactThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] items-start py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink) self-start" />
        <span className="w-[38%] h-[2px] rounded-[1px] bg-[#2f6df6] self-start" />
      </span>

      <span className="flex flex-1 gap-[5px] pt-0 px-[6px] pb-[7px]">
        <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="flex flex-wrap gap-[2px]">
            <span className="w-[40%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
            <span className="w-[40%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
            <span className="w-[56%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
            <span className="w-[40%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
          </span>
        </span>
      </span>
    </span>
  );
}
