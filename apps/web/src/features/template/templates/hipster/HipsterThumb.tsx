import { THUMB } from '../../thumbStyles.js';

/**
 * Hipster, at chooser scale.
 *
 * A charcoal name band over a grey sidebar with the initials' disc and small
 * coloured labels, beside a work history hung off a dated spine.
 */
export function HipsterThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-none flex-col gap-[3px] items-center bg-(--t-charcoal) p-[6px]">
        <span className="w-[80%] h-[4px] rounded-[1px] bg-white" />
      </span>
      <span className="flex flex-1">
        <span className="flex flex-1 flex-col gap-[3px] items-end min-w-0 bg-[#e6e6e6] py-[7px] px-[5px]">
          <span className="w-[14px] h-[14px] flex-none border-[length:1px] border-solid border-(--t-faint) rounded-[50%]" />
          <span className="w-[50%] h-[3px] bg-[#2bb3e6]" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-[50%] h-[3px] bg-[#2bb3e6]" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-grey)" />
        </span>
        <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0 py-[7px] px-[5px]">
          <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[1px] bg-(--t-grey)" />
          {[0, 1].map((i) => (
            <span key={i} className="flex gap-[3px] w-full">
              <span className="w-[22%] h-[2px] rounded-[1px] bg-(--t-grey)" />
              <span className="relative w-[1px] self-stretch bg-(--t-faint)" />
              <span className="flex flex-1 flex-col gap-[2px] min-w-0">
                <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
                <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
              </span>
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
