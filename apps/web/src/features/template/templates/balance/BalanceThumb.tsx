import { THUMB } from '../../thumbStyles.js';

/**
 * Balance, at chooser scale.
 *
 * The name and headline on one line over a full rule, then two equal columns
 * parted by a hairline, each heading opened by a small bracket.
 */
export function BalanceThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-end justify-between px-[6px] pt-[7px] pb-[2px]">
        <span className="w-[46%] h-[4px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[30%] h-[2px] rounded-[1px] bg-[#2b6c8f]" />
      </span>
      <span className="mx-[6px] h-[1.5px] bg-(--t-ink)" />
      <span className="flex flex-1 gap-[4px] py-[5px] px-[6px]">
        {[0, 1].map((c) => (
          <span
            key={c}
            className={`flex flex-1 flex-col gap-[3px] ${c ? 'border-l-[0.5px] border-solid border-(--t-faint) pl-[4px]' : ''}`}
          >
            {[0, 1, 2].map((i) => (
              <span key={i} className="flex flex-col gap-[2px]">
                <span className="flex items-center gap-[2px]">
                  <span className="h-[4px] w-[2px] flex-none border-[0.5px] border-r-0 border-solid border-[#2b6c8f]" />
                  <span className="w-[50%] h-[2px] rounded-[1px] bg-[#2b6c8f]" />
                </span>
                <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
                <span className="w-[74%] h-[2px] rounded-[1px] bg-(--t-faint)" />
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
