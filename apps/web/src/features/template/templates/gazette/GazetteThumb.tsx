import { THUMB } from '../../thumbStyles.js';

/**
 * Gazette, at chooser scale.
 *
 * A masthead between a thick and a thin rule, a dateline bar, and two columns
 * with a red drop cap opening the wide one.
 */
export function GazetteThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col gap-[2px] pt-[6px] px-[6px]">
        <span className="h-[2px] bg-(--t-ink)" />
        <span className="h-[0.5px] bg-(--t-ink)" />
        <span className="w-[72%] h-[6px] rounded-[1px] bg-(--t-ink) self-center my-[1px]" />
        <span className="flex justify-center gap-[3px] py-[1px] border-y-[0.5px] border-solid border-(--t-ink)">
          <span className="w-[16%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-[16%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-[16%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
        </span>
      </span>
      <span className="flex flex-1 gap-[5px] py-[5px] px-[6px]">
        <span className="flex flex-[1.6] flex-col gap-[3px] min-w-0">
          <span className="h-[1.5px] bg-(--t-ink)" />
          <span className="flex gap-[2px]">
            <span className="flex-none w-[6px] h-[7px] bg-[#9b1c1c]" />
            <span className="flex flex-1 flex-col gap-[2px]">
              <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
              <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
            </span>
          </span>
          <span className="h-[1.5px] mt-[2px] bg-(--t-ink)" />
          <span className="w-[64%] h-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="w-[88%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="h-[1.5px] bg-(--t-ink)" />
          <span className="w-[80%] h-[2.5px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="h-[1.5px] mt-[2px] bg-(--t-ink)" />
          <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
      </span>
    </span>
  );
}
