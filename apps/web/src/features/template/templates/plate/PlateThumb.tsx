import { THUMB } from '../../thumbStyles.js';

/**
 * Plate, at chooser scale.
 *
 * The name in spaced capitals inside a ruled plate over one contact line,
 * headings as small plates of their own, and a wide column beside a narrow one
 * beyond a hairline.
 */
export function PlateThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col items-center gap-[2px] pt-[6px] px-[6px]">
        <span className="flex w-[64%] justify-center py-[2px] border-[0.75px] border-solid border-[#222222]">
          <span className="w-[76%] h-[3px] bg-[#222222] [mask:repeating-linear-gradient(90deg,#000_0_3px,transparent_3px_4px)]" />
        </span>
        <span className="w-[38%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
        <span className="w-[66%] h-[1.5px] rounded-[1px] bg-(--t-faint)" />
      </span>
      <span className="flex flex-1 gap-[3px] py-[5px] px-[5px]">
        <Column count={3} />
        <span className="w-[0.5px] bg-(--t-faint)" />
        <span className="flex w-[34%] flex-col">
          <Column count={2} />
        </span>
      </span>
    </span>
  );
}

function Column({ count }: { count: number }) {
  return (
    <span className="flex flex-1 flex-col gap-[3px] min-w-0">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="flex flex-col gap-[2px]">
          <span className="flex w-[56%] justify-center py-[1px] border-[0.5px] border-solid border-[#222222]">
            <span className="w-[70%] h-[1.5px] bg-[#222222]" />
          </span>
          <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
          <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint)" />
        </span>
      ))}
    </span>
  );
}
