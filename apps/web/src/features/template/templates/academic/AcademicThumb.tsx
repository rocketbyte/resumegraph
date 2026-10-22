import { THUMB } from '../../thumbStyles.js';

/**
 * Academic, at chooser scale.
 *
 * The name at the left with the contact block and the initials' frame at the
 * right, then headings led by a green bar sitting in the date margin, and
 * every entry hung off its dates.
 */
export function AcademicThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex gap-[5px] items-center pt-[7px] px-[6px] pb-[4px]">
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[38%] h-[2px] rounded-[1px] bg-(--t-grey)" />
        </span>
        <span className="flex-none w-[11px] h-[13px] border-[length:1px] border-solid border-[#5aae46]" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] items-start py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="flex gap-[3px] items-center w-full">
              <span className="flex-none w-[22%] h-[2px] bg-[#5aae46]" />
              <span className="self-start w-[26%] h-[3px] mt-0 rounded-[1px] bg-[#5aae46] flex-none" />
            </span>
            <span className="flex gap-[3px] w-full">
              <span className="w-[22%] h-[2px] rounded-[1px] bg-(--t-grey)" />
              <span className="flex flex-1 flex-col gap-[2px] min-w-0">
                <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
                <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
              </span>
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
