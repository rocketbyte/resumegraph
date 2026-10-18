import { THUMB_PANELLED } from '../../thumbStyles.js';

/**
 * Polished, at chooser scale.
 *
 * The rail is on the LEFT and carries the name, which is what tells it from
 * Elegant at a size where both are mostly a painted panel.
 */
export function PolishedThumb() {
  return (
    <span className={THUMB_PANELLED} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] items-start min-w-0 bg-[#15514c] py-[7px] px-[5px]">
        <span className="w-[80%] h-[4px] rounded-[1px] bg-white" />
        <span className="w-[14px] h-[14px] flex-none border-[length:1px] border-solid border-(--t-faint) rounded-[50%] border-[rgb(255_255_255_/_70%)]" />
        <span className="w-full h-[2px] rounded-[1px] bg-[rgb(255_255_255_/_55%)]" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-[rgb(255_255_255_/_55%)] self-start" />
      </span>
      <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0 py-[7px] px-[5px]">
        {/* No name here: it heads the rail. */}
        <span className="w-[38%] h-[2px] rounded-[1px] bg-[#2f6df6]" />
        <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
        <span className="w-full h-[1px] bg-(--t-grey)" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
        <span className="w-full h-[1px] bg-(--t-grey)" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
      </span>
    </span>
  );
}
