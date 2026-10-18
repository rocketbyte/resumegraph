import { THUMB } from '../../thumbStyles.js';

/**
 * Timeline, at chooser scale.
 *
 * One column, and the thing that names it: a dated column at the left with a
 * ruled spine and a dot per entry. At 5rem the spine is the only mark that
 * registers, so it is drawn at full strength.
 */
export function TimelineThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] items-start py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink) self-start" />
        <span className="w-[38%] h-[2px] rounded-[1px] bg-[#d99328] self-start" />

        <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />

        <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
        {[0, 1].map((i) => (
          <span key={i} className="flex gap-[3px] w-full">
            <span className="w-[22%] h-[2px] rounded-[1px] bg-(--t-grey)" />
            <span className="relative w-[1px] self-stretch bg-(--t-faint)">
              <span className="absolute top-0 left-[-1px] w-[3px] h-[3px] rounded-[50%] bg-(--t-ink)" />
            </span>
            <span className="flex flex-1 flex-col gap-[2px] min-w-0">
              <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
              <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
