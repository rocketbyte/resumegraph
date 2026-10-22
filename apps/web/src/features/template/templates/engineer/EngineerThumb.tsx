import { THUMB } from '../../thumbStyles.js';

/**
 * Engineer, at chooser scale.
 *
 * A centred serif name over one contact line, small-capital headings over a
 * hairline, and entries set as four corners: dense, plain and one column.
 */
export function EngineerThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] items-center py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[52%] h-[1px] rounded-[1px] bg-(--t-grey)" />
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
            <span className="w-full h-[1px] bg-(--t-ink)" />
            <span className="flex gap-[4px] items-center w-full">
              <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint) flex-1" />
              <span className="w-[18%] h-[2px] rounded-[1px] bg-(--t-grey) flex-none" />
            </span>
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
        ))}
      </span>
    </span>
  );
}
