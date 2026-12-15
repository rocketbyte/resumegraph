import { THUMB } from '../../thumbStyles.js';

/**
 * Block, at chooser scale.
 *
 * The name on a flat highlighter block, black tab headings, and every entry in
 * a heavy box with a hard offset shadow.
 */
export function BlockThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col gap-[2px] px-[6px] pt-[6px]">
        <span className="w-[56%] h-[5px] bg-[#ffd83a] p-[1px]">
          <span className="block h-full w-[88%] bg-(--t-ink)" />
        </span>
        <span className="w-[34%] h-[1.5px] rounded-[1px] bg-(--t-charcoal)" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="w-[28%] h-[3px] bg-(--t-ink)" />
            <span className="flex flex-col gap-[1.5px] border-[1px] border-solid border-(--t-ink) p-[2px] shadow-[1.5px_1.5px_0_#2c2c2c]">
              <span className="w-[60%] h-[2px] bg-(--t-ink)" />
              <span className="w-full h-[1.5px] bg-(--t-faint)" />
              <span className="w-[80%] h-[1.5px] bg-(--t-faint)" />
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
