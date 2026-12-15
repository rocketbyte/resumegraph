import { THUMB } from '../../thumbStyles.js';

/**
 * Reel, at chooser scale.
 *
 * A typewritten title page: the name centred and underlined, sluglines over a
 * dashed rule, and the work indented like dialogue.
 */
export function ReelThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col items-center gap-[1.5px] pt-[7px]">
        <span className="w-[46%] h-[3px] bg-(--t-ink)" />
        <span className="w-[46%] h-[0.5px] bg-(--t-ink)" />
        <span className="w-[60%] h-[1.5px] bg-(--t-grey)" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="w-[40%] h-[2px] bg-(--t-ink)" />
            <span className="w-full border-t-[0.5px] border-dashed border-(--t-grey)" />
            <span className="ml-[16%] w-[70%] h-[2px] bg-(--t-faint)" />
            <span className="ml-[16%] w-[62%] h-[2px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}
