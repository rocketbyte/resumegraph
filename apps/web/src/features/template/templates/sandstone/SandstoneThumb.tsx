import { THUMB } from '../../thumbStyles.js';

/**
 * Sandstone, at chooser scale.
 *
 * A sand panel with the photo in an arched frame beside the name, then italic
 * headings over a short terracotta stroke in two columns.
 */
export function SandstoneThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-center gap-[4px] mt-[6px] mx-[5px] py-[4px] px-[4px] rounded-[1px] bg-[#f3ebe0]">
        <span className="flex-none w-[10px] h-[13px] rounded-t-[5px] rounded-b-[1px] border-[1px] border-solid border-white bg-[#e7d6c3]" />
        <span className="flex flex-1 flex-col gap-[2px] min-w-0">
          <span className="w-[62%] h-[3.5px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[48%] h-[1.5px] rounded-[1px] bg-[#b4583a]" />
        </span>
      </span>
      <span className="flex flex-col gap-[2px] pt-[4px] px-[6px]">
        <span className="w-[24%] h-[2.5px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[8%] h-[1px] rounded-[1px] bg-[#b4583a]" />
        <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
      </span>
      <span className="flex flex-1 gap-[5px] py-[4px] px-[6px]">
        {[1.6, 1].map((grow, c) => (
          <span
            key={c}
            className="flex flex-col gap-[2px] min-w-0"
            style={{ flex: grow }}
          >
            <span className="w-[40%] h-[2.5px] rounded-[1px] bg-(--t-ink) mt-[2px]" />
            <span className="w-[12%] h-[1px] rounded-[1px] bg-[#b4583a]" />
            <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
            <span className="w-[88%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
        ))}
      </span>
    </span>
  );
}
