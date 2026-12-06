import { THUMB } from '../../thumbStyles.js';

/**
 * Poster, at chooser scale.
 *
 * The name huge in two lines with the surname in coral, a round photo, and
 * heavy short headings over a wide column and a narrow one.
 */
export function PosterThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-start justify-between gap-[4px] pt-[7px] px-[6px] pb-[4px]">
        <span className="flex flex-1 flex-col gap-[2px] min-w-0">
          <span className="w-[62%] h-[5px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[70%] h-[5px] rounded-[1px] bg-[#e4572e]" />
          <span className="w-[20%] h-[1.5px] rounded-[1px] bg-[#e4572e] mt-[2px]" />
        </span>
        <span className="flex-none w-[13px] h-[13px] rounded-[50%] border-[1.5px] border-solid border-[#e4572e] bg-[#fdece6]" />
      </span>
      <span className="mx-[6px] h-[1px] bg-(--t-ink)" />
      <span className="flex flex-1 gap-[5px] py-[5px] px-[6px]">
        <span className="flex flex-[1.6] flex-col gap-[3px] min-w-0">
          <span className="w-[40%] h-[3px] rounded-[1px] bg-(--t-ink) mt-[2px]" />
          <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="w-[88%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="w-[46%] h-[3px] rounded-[1px] bg-(--t-ink) mt-[2px]" />
          <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="w-[50%] h-[3px] rounded-[1px] bg-(--t-ink) mt-[2px]" />
          <span className="flex flex-wrap gap-[2px]">
            <span className="w-[14px] h-[3px] rounded-[2px] bg-(--t-ink)" />
            <span className="w-[9px] h-[3px] rounded-[2px] bg-(--t-ink)" />
          </span>
          <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
      </span>
    </span>
  );
}
