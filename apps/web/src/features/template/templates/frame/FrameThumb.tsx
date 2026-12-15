import { THUMB } from '../../thumbStyles.js';

/**
 * Frame, at chooser scale.
 *
 * A fine double rule around the page with the name cut into its top edge, and
 * headings centred between short rules.
 */
export function FrameThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="relative m-[3px] flex flex-1 flex-col gap-[3px] border-[1.5px] border-double border-[#2f4a6b] px-[5px] pb-[4px] pt-[6px]">
        <span className="absolute -top-[3px] left-1/2 w-[46%] -translate-x-1/2 bg-white px-[2px]">
          <span className="block h-[4px] rounded-[1px] bg-[#1d2b3d]" />
        </span>
        <span className="mx-auto w-[64%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="flex items-center gap-[2px]">
              <span className="flex-1 h-[0.5px] bg-[#2f4a6b]" />
              <span className="w-[26%] h-[2px] rounded-[1px] bg-[#2f4a6b]" />
              <span className="flex-1 h-[0.5px] bg-[#2f4a6b]" />
            </span>
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[78%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}
