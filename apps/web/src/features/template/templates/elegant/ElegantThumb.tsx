import { THUMB_PANELLED } from '../../thumbStyles.js';

/**
 * Elegant, at chooser scale.
 *
 * A painted rail down the right, full height, with the disc at its top. At
 * 5rem the panel is the only thing that registers, which is exactly what the
 * template is.
 */
export function ElegantThumb() {
  return (
    <span className={THUMB_PANELLED} aria-hidden="true">
      <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0 py-[7px] px-[5px]">
        <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink) self-start" />
        <span className="w-[38%] h-[2px] rounded-[1px] bg-[#2f6df6]" />
        <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
        <span className="w-full h-[1px] bg-(--t-grey)" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
        <span className="w-full h-[1px] bg-(--t-grey)" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] items-center min-w-0 bg-[#1f3448] py-[7px] px-[5px]">
        <span className="w-[14px] h-[14px] flex-none border-[length:1px] border-solid border-(--t-faint) rounded-[50%] border-[rgb(255_255_255_/_70%)]" />
        <span className="w-full h-[2px] rounded-[1px] bg-[rgb(255_255_255_/_55%)]" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-[rgb(255_255_255_/_55%)] self-start" />
        <span className="w-full h-[2px] rounded-[1px] bg-[rgb(255_255_255_/_55%)]" />
      </span>
    </span>
  );
}
