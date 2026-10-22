import { THUMB } from '../../thumbStyles.js';

/**
 * Meridian, at chooser scale.
 *
 * The three things that make it neither Harvard nor Executive, and nothing else:
 * a **charcoal crown band** bleeding to the page edges with the monogram centred
 * in it, the **accent rule** directly beneath it, and a body **split by a
 * divider** into a wide column and a narrow rail. At 5rem those are the only
 * differences anyone can actually see, so they are the only ones drawn.
 */
export function MeridianThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-none flex-col gap-[3px] items-center bg-(--t-charcoal) p-[6px]">
        <span className="w-[40%] h-[1px] bg-[#9b9b9b]" />
        <span className="w-[80%] h-[4px] rounded-[1px] bg-white" />
      </span>
      <span className="flex-none h-[4px] bg-(--t-accent)" />

      <span className="flex flex-1 gap-[5px] p-[6px]">
        <span className="flex flex-[344] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
        {/* The rail, and the hairline it hangs off — the divider is this
            element's border, exactly as it is in the document. */}
        <span className="flex flex-[174] flex-col gap-[3px] min-w-0 pl-[4px] border-l-[length:1px] border-l-(--t-ink)">
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
      </span>
    </span>
  );
}
