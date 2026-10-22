import { THUMB } from '../../thumbStyles.js';

/**
 * Double Column, at chooser scale.
 *
 * Heavy ruled headings in both columns — the thing that separates it from
 * Modern's hairlines at this size — and filled chips rather than outlined.
 */
export function DoubleColumnThumb() {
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
        <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[30%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-full h-[1.5px] bg-(--t-ink)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[30%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-full h-[1.5px] bg-(--t-ink)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        </span>
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="self-start w-[30%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-full h-[1.5px] bg-(--t-ink)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="flex flex-wrap gap-[2px]">
            <span className="w-[40%] h-[4px] border-0 rounded-[1px] bg-[#eef1f5]" />
            <span className="w-[56%] h-[4px] border-0 rounded-[1px] bg-[#eef1f5]" />
          </span>
        </span>
      </span>
    </span>
  );
}
