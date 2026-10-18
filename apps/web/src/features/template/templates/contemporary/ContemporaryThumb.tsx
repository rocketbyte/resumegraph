import { THUMB } from '../../thumbStyles.js';

/**
 * Contemporary, at chooser scale.
 *
 * The disc sits BESIDE the name rather than opposite it, and each heading is
 * marked by a short accent rule instead of a line across the column — the two
 * things that separate it from Stylish at this size.
 */
export function ContemporaryThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex gap-[5px] items-center pt-[7px] px-[6px] pb-[4px]">
        <span className="w-[14px] h-[14px] flex-none border-[length:1px] border-solid border-(--t-faint) rounded-[50%]" />
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink) self-start" />
          <span className="w-[74%] h-[5px] rounded-[999px] bg-[#e4f2ea]" />
        </span>
      </span>

      <span className="flex flex-1 gap-[5px] pt-0 px-[6px] pb-[7px]">
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="self-start w-[20%] h-[2px] mt-[4px] rounded-[1px] bg-(--t-ink) relative after:content-[''] after:absolute after:top-[3px] after:left-0 after:w-[8px] after:h-[1px] after:bg-[#2f9e6b]" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[20%] h-[2px] mt-[4px] rounded-[1px] bg-(--t-ink) relative after:content-[''] after:absolute after:top-[3px] after:left-0 after:w-[8px] after:h-[1px] after:bg-[#2f9e6b]" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="flex flex-wrap gap-[2px]">
            <span className="w-[56%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
            <span className="w-[40%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
          </span>
        </span>
        <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[20%] h-[2px] mt-[4px] rounded-[1px] bg-(--t-ink) relative after:content-[''] after:absolute after:top-[3px] after:left-0 after:w-[8px] after:h-[1px] after:bg-[#2f9e6b]" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[20%] h-[2px] mt-[4px] rounded-[1px] bg-(--t-ink) relative after:content-[''] after:absolute after:top-[3px] after:left-0 after:w-[8px] after:h-[1px] after:bg-[#2f9e6b]" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
      </span>
    </span>
  );
}
