import { THUMB } from '../../thumbStyles.js';

/**
 * Ribbon, at chooser scale.
 *
 * The photo in a plum ring beside the name, and every heading a plum ribbon
 * running in from the paper's edge to a swallowtail notch.
 */
export function RibbonThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-center gap-[4px] pt-[7px] px-[6px]">
        <span className="flex-none w-[12px] h-[12px] rounded-[50%] border-[1.5px] border-solid border-[#6d2e6a] bg-[#f3e9f2]" />
        <span className="flex flex-1 flex-col gap-[2px] min-w-0">
          <span className="w-[64%] h-[4px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[46%] h-[2px] rounded-[1px] bg-[#6d2e6a]" />
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] pr-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="w-[34%] h-[4px] mt-[2px] bg-[#6d2e6a] [clip-path:polygon(0_0,100%_0,82%_50%,100%_100%,0_100%)]" />
            <span className="flex flex-col gap-[3px] pl-[6px]">
              <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
              <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
