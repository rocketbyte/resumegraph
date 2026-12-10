import { THUMB } from '../../thumbStyles.js';

/**
 * Forge, at chooser scale.
 *
 * A hazard stripe across the top over a condensed capital name, and headings
 * as charcoal tags with a safety-orange edge.
 */
export function ForgeThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="h-[4px] [background:repeating-linear-gradient(-45deg,#f08a00_0_3px,#1f2328_3px_6px)]" />
      <span className="flex flex-col gap-[2px] pt-[5px] px-[6px]">
        <span className="w-[54%] h-[5px] rounded-[0.5px] bg-[#1f2328]" />
        <span className="w-[36%] h-[2px] rounded-[1px] bg-[#f08a00]" />
        <span className="w-[72%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="flex w-[40%] items-center h-[4px] mt-[1px] bg-[#1f2328] border-l-[2px] border-solid border-[#f08a00] px-[2px]">
              <span className="w-[70%] h-[1.5px] bg-white" />
            </span>
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[74%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}
