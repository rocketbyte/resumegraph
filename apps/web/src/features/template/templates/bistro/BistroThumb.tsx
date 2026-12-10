import { THUMB } from '../../thumbStyles.js';

/**
 * Bistro, at chooser scale.
 *
 * A centred italic name over spaced capitals and a fine rule with a small
 * diamond, and every role joined to its dates by a dotted leader.
 */
export function BistroThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col items-center gap-[2px] pt-[7px] px-[6px]">
        <span className="w-[54%] h-[4px] rounded-[1px] bg-[#2a2422] -skew-x-12" />
        <span className="w-[40%] h-[1.5px] bg-[#8a2d3b] [mask:repeating-linear-gradient(90deg,#000_0_2px,transparent_2px_3px)]" />
        <span className="relative flex w-[60%] items-center justify-center h-[4px]">
          <span className="absolute inset-x-0 h-[0.5px] bg-[#8a2d3b]" />
          <span className="relative w-[3px] h-[3px] rotate-45 bg-[#8a2d3b]" />
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[4px] px-[7px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="self-center w-[30%] h-[2.5px] mt-[1px] rounded-[1px] bg-[#8a2d3b] -skew-x-12" />
            <span className="flex items-end gap-[1px]">
              <span className="w-[34%] h-[2px] rounded-[1px] bg-(--t-ink)" />
              <span className="flex-1 h-[0.75px] mb-[0.5px] [background:radial-gradient(circle,var(--t-grey)_0.4px,transparent_0.5px)_0_0/2px_1px_repeat-x]" />
              <span className="w-[16%] h-[2px] rounded-[1px] bg-(--t-grey)" />
            </span>
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}
