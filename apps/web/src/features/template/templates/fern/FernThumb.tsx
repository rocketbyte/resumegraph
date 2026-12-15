import { THUMB } from '../../thumbStyles.js';

/**
 * Fern, at chooser scale.
 *
 * A sage band with a rounded lower edge and a sprig, italic headings over a
 * hairline, and leaves for bullets.
 */
export function FernThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="relative flex h-[20px] flex-col justify-center gap-[2px] rounded-b-[8px] bg-[#e4ece2] px-[6px]">
        <span className="w-[52%] h-[4px] rounded-[1px] bg-[#3d6b4a]" />
        <span className="w-[36%] h-[1.5px] rounded-[1px] bg-[#6c8f6f]" />
        <span className="absolute right-[6px] top-[4px] h-[9px] w-[5px] rounded-[0_100%_0_100%] bg-[#5f8f63]" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="w-[32%] h-[2.5px] -skew-x-12 rounded-[1px] bg-[#3d6b4a]" />
            <span className="w-full h-[0.5px] bg-[#b9ccb7]" />
            {[88, 70].map((w) => (
              <span key={w} className="flex items-center gap-[2px]">
                <span className="h-[2px] w-[2px] flex-none rounded-[0_100%_0_100%] bg-[#5f8f63]" />
                <span
                  className="h-[2px] rounded-[1px] bg-(--t-faint)"
                  style={{ width: `${w}%` }}
                />
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
