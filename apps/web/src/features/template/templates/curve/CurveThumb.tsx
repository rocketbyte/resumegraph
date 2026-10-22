import { THUMB } from '../../thumbStyles.js';

/**
 * Curve, at chooser scale.
 *
 * The name with a framed portrait slot at the right, headings over a green
 * rule that fades out, and every entry hung off its dates beside a small
 * crimson marker.
 */
export function CurveThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex gap-[5px] items-center pt-[7px] px-[6px] pb-[4px]">
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          <span className="w-[58%] h-[4px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[38%] h-[2px] rounded-[1px] bg-(--t-grey)" />
        </span>
        <span className="flex-none w-[11px] h-[13px] border-0 bg-[#cfe6f5]" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] items-start py-[7px] px-[6px] in-data-[slot=row-thumb]:p-[3px] in-data-[slot=row-thumb]:gap-[2px]">
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="self-start w-[34%] h-[3px] mt-[3px] rounded-[1px] bg-(--t-ink)" />
            <span className="w-full h-[1.5px] [background:linear-gradient(90deg,_#b5cf6b,_transparent)]" />
            {[0, 1].map((j) => (
              <span key={j} className="flex gap-[3px] w-full">
                <span className="w-[22%] h-[2px] rounded-[1px] bg-(--t-grey)" />
                <span className="flex-none w-[3px] h-[4px] bg-[#8b0a3a]" />
                <span className="flex flex-1 flex-col gap-[2px] min-w-0">
                  <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
                </span>
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
