import { THUMB } from '../../thumbStyles.js';

/**
 * Nord, at chooser scale.
 *
 * Nothing but light type and space: a large light name, small headings each
 * closed by a dot, and a quiet narrow column — no rules, no fills.
 */
export function NordThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col gap-[3px] pt-[9px] px-[8px]">
        <span className="w-[64%] h-[4px] rounded-[1px] bg-[#8a939e]" />
        <span className="w-[42%] h-[2px] rounded-[1px] bg-[#4a6d8c]" />
      </span>
      <span className="flex flex-1 gap-[6px] py-[7px] px-[8px]">
        {[1.6, 1].map((grow, c) => (
          <span
            key={c}
            className="flex flex-col gap-[3px] min-w-0"
            style={{ flex: grow }}
          >
            {[0, 1].map((i) => (
              <span key={i} className="flex flex-col gap-[3px] mb-[3px]">
                <span className="flex items-end gap-[1px]">
                  <span className="w-[42%] h-[2.5px] rounded-[1px] bg-[#8a939e]" />
                  <span className="w-[1.5px] h-[1.5px] rounded-[50%] bg-[#4a6d8c]" />
                </span>
                <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
                <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
