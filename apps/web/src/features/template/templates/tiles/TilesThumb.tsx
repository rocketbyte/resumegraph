import { THUMB } from '../../thumbStyles.js';

/**
 * Tiles, at chooser scale.
 *
 * A rounded indigo banner with the photo, then every entry on a soft card of
 * its own, in a wide column and a narrow one.
 */
export function TilesThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-center gap-[4px] mt-[6px] mx-[5px] py-[4px] px-[4px] rounded-[3px] bg-[#4f46e5]">
        <span className="flex-none w-[10px] h-[10px] rounded-[50%] border-[1px] border-solid border-white bg-[rgb(255_255_255_/_20%)]" />
        <span className="flex flex-1 flex-col gap-[2px] min-w-0">
          <span className="w-[64%] h-[3px] rounded-[1px] bg-[#ffffff]" />
          <span className="w-[44%] h-[1.5px] rounded-[1px] bg-[rgb(255_255_255_/_70%)]" />
        </span>
      </span>
      <span className="flex flex-1 gap-[3px] py-[4px] px-[5px]">
        {[1.6, 1].map((grow, c) => (
          <span
            key={c}
            className="flex flex-col gap-[3px] min-w-0"
            style={{ flex: grow }}
          >
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="flex flex-col gap-[2px] p-[2px] rounded-[2px] border-[0.5px] border-solid border-[#e3e5fa] bg-[#f5f6fe]"
              >
                <span className="w-[60%] h-[2px] rounded-[1px] bg-(--t-ink)" />
                <span className="w-[100%] h-[1.5px] rounded-[1px] bg-(--t-faint)" />
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
