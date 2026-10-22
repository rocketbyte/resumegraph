import { THUMB } from '../../thumbStyles.js';

/**
 * Split, at chooser scale.
 *
 * An oversized light name over a full-width hairline, then a narrow column
 * on the left beside the wide one — the left column is written first.
 */
export function SplitThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] items-center py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        <span className="w-[72%] h-[5px] rounded-[1px] bg-(--t-grey)" />
        <span className="w-[52%] h-[1px] rounded-[1px] bg-(--t-grey)" />
      </span>
      <span className="flex-none h-[1px] bg-(--t-faint) my-0 mx-[6px]" />
      <span className="flex flex-1 gap-[5px] p-[6px]">
        <span className="flex flex-[160] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        </span>
        <span className="flex flex-[312] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        </span>
      </span>
    </span>
  );
}
