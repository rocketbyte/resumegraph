import { THUMB } from '../../thumbStyles.js';

/**
 * Campus, at chooser scale.
 *
 * The name beside contact lines flush right, and headings as soft tinted bands
 * with a blue edge, education first.
 */
export function CampusThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-start justify-between gap-[4px] pt-[7px] px-[6px]">
        <span className="flex w-[52%] flex-col gap-[2px]">
          <span className="w-full h-[4px] rounded-[1px] bg-[#1b2333]" />
          <span className="w-[62%] h-[2px] rounded-[1px] bg-[#1f4fd1]" />
        </span>
        <span className="flex w-[30%] flex-col items-end gap-[1.5px]">
          {[90, 70, 80].map((w) => (
            <span
              key={w}
              className="h-[1.5px] rounded-[1px] bg-(--t-grey)"
              style={{ width: `${w}%` }}
            />
          ))}
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[5px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="flex items-center h-[4px] mt-[1px] px-[2px] bg-[#e7edfb] border-l-[1.5px] border-solid border-[#1f4fd1]">
              <span className="w-[34%] h-[2px] rounded-[1px] bg-[#1b2333]" />
            </span>
            <span className="flex justify-between px-[1px]">
              <span className="w-[50%] h-[2px] rounded-[1px] bg-(--t-ink)" />
              <span className="w-[18%] h-[2px] rounded-[1px] bg-(--t-grey)" />
            </span>
            <span className="w-[86%] h-[2px] mx-[1px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}
