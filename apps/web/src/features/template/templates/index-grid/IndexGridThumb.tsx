import { THUMB } from '../../thumbStyles.js';

/**
 * Index, at chooser scale.
 *
 * A Swiss grid: a red square in the narrow column beside the name, and each
 * section opening on a heavy black rule with its heading hung at the left.
 */
export function IndexGridThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex gap-[4px] pt-[7px] px-[6px]">
        <span className="flex w-[26%] flex-none">
          <span className="w-[6px] h-[6px] bg-[#e2231a]" />
        </span>
        <span className="flex flex-1 flex-col gap-[2px] min-w-0">
          <span className="w-[80%] h-[5px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[56%] h-[2px] rounded-[1px] bg-(--t-ink)" />
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-[4px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px] w-full">
            <span className="h-[1.5px] bg-(--t-ink)" />
            <span className="flex gap-[4px]">
              <span className="flex w-[26%] flex-none">
                <span className="w-[70%] h-[2px] rounded-[1px] bg-(--t-ink)" />
              </span>
              <span className="flex flex-1 flex-col gap-[2px] min-w-0">
                <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
                <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
              </span>
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
