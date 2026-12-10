import { THUMB } from '../../thumbStyles.js';

/**
 * Civic, at chooser scale.
 *
 * A double rule opening every section, headings as bold capitals after a navy
 * square, and each role's organisation, place and dates on one quiet line.
 */
export function CivicThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col items-center gap-[2px] pt-[7px] px-[6px]">
        <span className="w-[52%] h-[4px] rounded-[1px] bg-[#1c2230]" />
        <span className="w-[68%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="w-full h-[2px] mt-[1px] border-y-[0.5px] border-solid border-[#1f3a68]" />
            <span className="flex items-center gap-[2px]">
              <span className="flex-none w-[2.5px] h-[2.5px] bg-[#1f3a68]" />
              <span className="w-[34%] h-[2.5px] rounded-[1px] bg-[#1c2230]" />
            </span>
            <span className="w-[62%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}
