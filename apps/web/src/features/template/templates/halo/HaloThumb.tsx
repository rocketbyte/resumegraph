import { THUMB } from '../../thumbStyles.js';

/**
 * Halo, at chooser scale.
 *
 * The photo or initials in a soft double ring, everything centred, and each
 * heading between two small dots.
 */
export function HaloThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col items-center gap-[2px] pt-[5px]">
        <span className="flex h-[13px] w-[13px] items-center justify-center rounded-full border-[0.5px] border-solid border-[#e3b9ac]">
          <span className="h-[10px] w-[10px] rounded-full border-[1px] border-solid border-[#c4553a] bg-[#f6e3dc]" />
        </span>
        <span className="w-[50%] h-[3.5px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[38%] h-[1.5px] rounded-[1px] bg-[#c4553a]" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[4px] px-[6px]">
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col items-center gap-[2px]">
            <span className="flex items-center gap-[2px]">
              <span className="h-[1.5px] w-[1.5px] rounded-full bg-[#c4553a]" />
              <span className="w-[22px] h-[2px] rounded-[1px] bg-[#c4553a]" />
              <span className="h-[1.5px] w-[1.5px] rounded-full bg-[#c4553a]" />
            </span>
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[80%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
        <span className="flex flex-wrap justify-center gap-[2px]">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="w-[16%] h-[3px] rounded-[1px] border-[0.5px] border-solid border-(--t-grey)"
            />
          ))}
        </span>
      </span>
    </span>
  );
}
