import { THUMB } from '../../thumbStyles.js';

/**
 * Executive, at chooser scale.
 *
 * The two things that make it not Harvard, and nothing else: a **navy band**
 * bleeding to the page edges with the monogram square in it, and a **two-column**
 * block under the first heading. At 5rem those are the only differences anyone
 * can actually see, so they are the only ones drawn.
 */
export function ExecutiveThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-none gap-[4px] items-center bg-(--t-navy) p-[6px]">
        <span className="flex-none w-[11px] h-[11px] border-[length:1px] border-solid border-[#ffffff]" />
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="w-[80%] h-[4px] rounded-[1px] bg-white" />
          <span className="w-[80%] h-[2px] rounded-[1px] bg-[rgb(255_255_255_/_70%)]" />
        </span>
      </span>

      <span className="flex flex-1 flex-col gap-[3px] items-center py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-navy)" />
        {/* Two columns, as the document has them — visual columns over one
            list, which is the distinction its ATS notes turn on. */}
        <span className="flex gap-[5px] w-full">
          <span className="flex flex-1 flex-col gap-[3px] min-w-0">
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
          <span className="flex flex-1 flex-col gap-[3px] min-w-0">
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
        </span>

        <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-navy)" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
      </span>
    </span>
  );
}
