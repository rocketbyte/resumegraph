import { THUMB } from '../../thumbStyles.js';

/**
 * Cobalt, at chooser scale.
 *
 * This miniature has a harder job than the other three. They each have a band —
 * a block of colour that reads as a template at 5rem before anything else
 * registers — and this template deliberately has none (`design.md`, decision 2).
 * So it has to earn its distinctiveness from structure, and the three things
 * that do that are: the **crest** beside two name lines, the **hairline** that
 * closes the header, and a body split with the **narrow rail on the LEFT** —
 * which is the one arrangement no other template in the catalog has.
 *
 * The headings are drawn in the accent with a rule under each, because at this
 * size the accent-on-white heading is the page's only colour and dropping it
 * would leave a miniature indistinguishable from Harvard's.
 */
export function CobaltThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-none gap-[4px] items-center pt-[7px] px-[6px] pb-[5px]">
        <span className="flex-none w-[13px] h-[11px] bg-(--t-cobalt) [clip-path:polygon(25%_0,_75%_0,_100%_50%,_75%_100%,_25%_100%,_0_50%)]" />
        <span className="flex flex-1 flex-col gap-[2px] min-w-0">
          <span className="w-[70%] h-[4px] rounded-[1px] bg-(--t-cobalt)" />
          <span className="w-[45%] h-[4px] rounded-[1px] bg-(--t-cobalt)" />
        </span>
      </span>
      <span className="flex-none h-[1px] bg-(--t-faint) my-0 mx-[6px]" />

      {/* Rail first, exactly as the document writes it. */}
      <span className="flex flex-1 gap-[5px] pt-[5px] px-[6px] pb-[6px]">
        <span className="flex flex-[160] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-cobalt)" />
          <span className="w-full h-[1px] bg-(--t-faint)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-cobalt)" />
          <span className="w-full h-[1px] bg-(--t-faint)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
        <span className="flex flex-[312] flex-col gap-[3px] min-w-0">
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-cobalt)" />
          <span className="w-full h-[1px] bg-(--t-faint)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-cobalt)" />
          <span className="w-full h-[1px] bg-(--t-faint)" />
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
        </span>
      </span>
    </span>
  );
}
