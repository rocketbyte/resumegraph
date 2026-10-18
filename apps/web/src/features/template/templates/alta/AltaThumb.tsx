import { THUMB } from '../../thumbStyles.js';

/**
 * Alta, at chooser scale.
 *
 * A heavy name over a coloured tagline with a disc at the right, then two
 * columns under gold-ruled headings: the work history wide, the rail with
 * its level dots narrow.
 */
export function AltaThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex gap-[5px] items-center pt-[7px] px-[6px] pb-[4px]">
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="w-[76%] h-[5px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[38%] h-[2px] rounded-[1px] bg-[#8f0d0d]" />
        </span>
        <span className="w-[15px] h-[15px] flex-none border-0 rounded-[50%] bg-[#ece6cf]" />
      </span>
      <span className="flex flex-1 gap-[5px] pt-0 px-[6px] pb-[7px]">
        <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-[#8f0d0d]" />
          <span className="w-full h-[1.5px] bg-[#e3cc7f]" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-[#8f0d0d]" />
          <span className="w-full h-[1.5px] bg-[#e3cc7f]" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        </span>
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-[#8f0d0d]" />
          <span className="w-full h-[1.5px] bg-[#e3cc7f]" />
          <span className="flex flex-wrap gap-[2px]">
            <span className="w-[40%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
            <span className="w-[56%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
          </span>
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-[#8f0d0d]" />
          <span className="w-full h-[1.5px] bg-[#e3cc7f]" />
          <span className="w-[60%] h-[3px] self-end [background:radial-gradient(circle,_#8f0d0d_1.2px,_transparent_1.4px)_0_0_/_20%_100%]" />
        </span>
      </span>
    </span>
  );
}
