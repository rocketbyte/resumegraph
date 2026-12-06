import { THUMB } from '../../thumbStyles.js';

/**
 * Regent, at chooser scale.
 *
 * Everything on the axis: a ringed monogram over the name in spaced capitals,
 * and headings centred between hairlines.
 */
export function RegentThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col items-center gap-[3px] pt-[7px] px-[6px]">
        <span className="w-[9px] h-[9px] rounded-[50%] border-[1px] border-solid border-[#1f4d3a] outline-[0.5px] outline-solid outline-[#1f4d3a] outline-offset-[1px]" />
        <span className="w-[56%] h-[3px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[36%] h-[1.5px] rounded-[1px] bg-[#1f4d3a]" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="flex items-center gap-[3px] mt-[2px]">
              <span className="flex-1 h-[0.5px] bg-(--t-grey)" />
              <span className="w-[24%] h-[2px] rounded-[1px] bg-[#1f4d3a] flex-none" />
              <span className="flex-1 h-[0.5px] bg-(--t-grey)" />
            </span>
            <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
        ))}
      </span>
    </span>
  );
}
