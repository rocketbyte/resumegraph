import { THUMB } from '../../thumbStyles.js';

/**
 * Stylish, at chooser scale.
 *
 * The narrow rail on the LEFT with a ring beside each highlight, the disc
 * where the portrait sits, and ruled headings — the arrangement that tells it
 * from Modern, whose rail is on the other side.
 */
export function StylishThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex gap-[5px] items-center pt-[7px] px-[6px] pb-[4px]">
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink) self-start" />
          <span className="w-[38%] h-[2px] rounded-[1px] bg-[#2f6df6]" />
        </span>
        <span className="w-[14px] h-[14px] flex-none border-[length:1px] border-solid border-(--t-faint) rounded-[50%]" />
      </span>

      <span className="flex flex-1 gap-[5px] pt-0 px-[6px] pb-[7px]">
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[1px] bg-(--t-grey)" />
          <span className="flex gap-[3px] items-center w-full">
            <span className="w-[4px] h-[4px] flex-none border-[length:1px] border-solid border-[#2f80f0] rounded-[50%]" />
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint) flex-1" />
          </span>
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="flex flex-wrap gap-[2px]">
            <span className="w-[56%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
            <span className="w-[40%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
          </span>
        </span>
        <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
      </span>
    </span>
  );
}
