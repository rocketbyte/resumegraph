import { THUMB } from '../../thumbStyles.js';

/**
 * Double Column with Logos, at chooser scale.
 *
 * Its own page is Double Column's, so the miniature has one job: show the mark
 * beside each entry, which is the whole of the difference.
 */
export function DoubleColumnLogosThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink) self-start" />
      <span className="w-[38%] h-[2px] rounded-[1px] bg-[#2f6df6]" />

      <span className="flex flex-1 gap-[5px] pt-0 px-[6px] pb-[7px]">
        <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[30%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-full h-[1.5px] bg-(--t-ink)" />
          {[0, 1].map((i) => (
            <span key={i} className="flex gap-[3px] w-full">
              <span className="w-[6px] h-[6px] flex-none border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
              <span className="flex flex-1 flex-col gap-[2px] min-w-0">
                <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
                <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
              </span>
            </span>
          ))}
        </span>
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="self-start w-[30%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-full h-[1.5px] bg-(--t-ink)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="flex flex-wrap gap-[2px]">
            <span className="w-[40%] h-[4px] border-0 rounded-[1px] bg-[#eef1f5]" />
            <span className="w-[56%] h-[4px] border-0 rounded-[1px] bg-[#eef1f5]" />
          </span>
        </span>
      </span>
    </span>
  );
}
