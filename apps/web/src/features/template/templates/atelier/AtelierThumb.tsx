import { THUMB_PANELLED } from '../../thumbStyles.js';

/**
 * Atelier, at chooser scale.
 *
 * The name running up a blush spine at the left; an italic headline opens
 * the wide column, ruled off in rose.
 */
export function AtelierThumb() {
  return (
    <span className={THUMB_PANELLED} aria-hidden="true">
      <span className="flex w-[18%] flex-none justify-center mt-[6px] mb-[30%] ml-[5px] bg-[#f4e6e8]">
        <span className="w-[3px] h-[70%] mt-[3px] rounded-[1px] bg-(--t-ink)" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] min-w-0 py-[6px] px-[5px]">
        <span className="w-[84%] h-[3px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[60%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
        <span className="h-[0.5px] bg-[#b0707f]" />
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px] w-full">
            <span className="w-[26%] h-[2px] rounded-[1px] bg-(--t-ink) mt-[2px]" />
            <span className="w-[10%] h-[0.75px] rounded-[1px] bg-[#b0707f]" />
            <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
        ))}
      </span>
    </span>
  );
}
