import { THUMB } from '../../thumbStyles.js';

/**
 * Crimson, at chooser scale.
 *
 * A centred name over a crimson job line and an icon row, then headings that
 * open in crimson beside a rule running on to the margin. The rule beside the
 * heading, not under it, is what tells it from Harvard at 5rem.
 */
export function CrimsonThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] items-center py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[38%] h-[2px] rounded-[1px] bg-[#dc3522]" />
        <span className="w-[52%] h-[1px] rounded-[1px] bg-(--t-grey)" />
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="flex gap-[3px] items-center w-full">
              <span className="self-start w-[34%] h-[3px] mt-0 rounded-[1px] [background:linear-gradient(90deg,_#dc3522_0_45%,_var(--t-ink)_45%)] flex-none" />
              <span className="w-full h-[1px] bg-(--t-grey) flex-1" />
            </span>
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
        ))}
      </span>
    </span>
  );
}
