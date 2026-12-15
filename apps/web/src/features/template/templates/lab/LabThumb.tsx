import { THUMB } from '../../thumbStyles.js';

/**
 * Lab, at chooser scale.
 *
 * A red margin line down the page, the header on faint graph paper, and each
 * entry's dates in the margin left of the line.
 */
export function LabThumb() {
  return (
    <span className={`${THUMB} relative`} aria-hidden="true">
      <span className="absolute inset-y-0 left-[24%] w-[0.5px] bg-[#d1495b]" />
      <span className="flex flex-col gap-[2px] bg-[linear-gradient(#e3ecf5_0.5px,transparent_0.5px),linear-gradient(90deg,#e3ecf5_0.5px,transparent_0.5px)] bg-[size:4px_4px] pb-[4px] pl-[28%] pr-[6px] pt-[6px]">
        <span className="w-[70%] h-[4px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[50%] h-[1.5px] rounded-[1px] bg-[#2f6b8a]" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] pr-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex items-start">
            <span className="mt-[3px] ml-[4%] w-[16%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
            <span className="ml-[8%] flex flex-1 flex-col gap-[2px]">
              <span className="w-[44%] h-[2px] rounded-[1px] bg-[#2f6b8a]" />
              <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
              <span className="w-[76%] h-[2px] rounded-[1px] bg-(--t-faint)" />
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
