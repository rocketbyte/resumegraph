import { THUMB } from '../../thumbStyles.js';

/**
 * Passport, at chooser scale.
 *
 * A tinted data page with the photo or initials in a rounded frame and a band
 * of chevrons along its foot, then languages right after the summary.
 */
export function PassportThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="m-[4px] flex flex-col overflow-hidden rounded-[2px] border-[0.5px] border-solid border-[#d8cbb6] bg-[#f3ede3]">
        <span className="flex items-center gap-[4px] p-[4px]">
          <span className="h-[12px] w-[10px] flex-none rounded-[2px] border-[0.5px] border-solid border-[#b7a88f] bg-[#e7dccb]" />
          <span className="flex flex-1 flex-col gap-[2px]">
            <span className="w-[80%] h-[3.5px] rounded-[1px] bg-(--t-ink)" />
            <span className="w-[60%] h-[1.5px] rounded-[1px] bg-[#8e2f3c]" />
          </span>
        </span>
        <span className="h-[2px] bg-[repeating-linear-gradient(90deg,#b7a88f_0_1px,transparent_1px_3px)]" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] pb-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="w-[30%] h-[2px] rounded-[1px] bg-[#8e2f3c]" />
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}
