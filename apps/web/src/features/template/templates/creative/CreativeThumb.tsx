import { THUMB } from '../../thumbStyles.js';

/**
 * Creative, at chooser scale.
 *
 * A band carrying the name and a disc, over two columns. Executive has a band
 * too, so what separates them here is the disc on it and the split beneath.
 */
export function CreativeThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-none gap-[4px] items-center bg-[#244059] p-[6px]">
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="w-[80%] h-[4px] rounded-[1px] bg-white" />
          <span className="w-[80%] h-[2px] rounded-[1px] bg-[rgb(255_255_255_/_70%)]" />
        </span>
        <span className="w-[14px] h-[14px] flex-none border-[length:1px] border-solid border-(--t-faint) rounded-[50%] border-[rgb(255_255_255_/_70%)]" />
      </span>

      <span className="flex flex-1 gap-[5px] pt-0 px-[6px] pb-[7px]">
        <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        </span>
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="self-start w-[22%] h-[2px] mt-[3px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-full h-[1px] bg-(--t-grey)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="flex flex-wrap gap-[2px]">
            <span className="w-[40%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
            <span className="w-[56%] h-[4px] border-[length:1px] border-solid border-(--t-faint) rounded-[1px]" />
          </span>
        </span>
      </span>
    </span>
  );
}
