import { THUMB } from '../../thumbStyles.js';

/**
 * Ledger, at chooser scale.
 *
 * The name over a heavy navy rule, and every heading reversed out of a solid
 * navy bar the width of the page.
 */
export function LedgerThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-end justify-between gap-[4px] pt-[7px] px-[6px] pb-[3px]">
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="w-[62%] h-[4px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[40%] h-[2px] rounded-[1px] bg-(--t-grey)" />
        </span>
        <span className="flex w-[26%] flex-col items-end gap-[2px]">
          <span className="w-[100%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-[80%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
        </span>
      </span>
      <span className="mx-[6px] h-[2px] bg-[#1f3a5f]" />
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="w-full h-[4px] mt-[2px] bg-[#1f3a5f]" />
            <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
        ))}
      </span>
    </span>
  );
}
