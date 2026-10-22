import { THUMB } from '../../thumbStyles.js';

/**
 * Prism, at chooser scale.
 *
 * A charcoal band carrying the name, then a narrow right-aligned label
 * column at the left beside the body, whose headings open in a colour of
 * their own.
 */
export function PrismThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-none flex-col gap-[3px] items-center bg-(--t-charcoal) py-[9px] px-[6px]">
        <span className="w-[80%] h-[4px] rounded-[1px] bg-white" />
        <span className="w-[40%] h-[1px] bg-[#9b9b9b]" />
      </span>
      <span className="flex flex-1 gap-[5px] p-[6px]">
        <span className="flex flex-[160] flex-col gap-[3px] min-w-0 items-end">
          <span className="self-end w-[60%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-end w-[60%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
        <span className="flex flex-[312] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] [background:linear-gradient(90deg,_#e5005d_0_40%,_var(--t-ink)_40%)]" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] [background:linear-gradient(90deg,_#2bb3e6_0_40%,_var(--t-ink)_40%)]" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        </span>
      </span>
    </span>
  );
}
