import { THUMB } from '../../thumbStyles.js';

/**
 * Fold, at chooser scale.
 *
 * The top corner folded down like a note, the contact details as a row of
 * pills, and a small folded tab before every heading.
 */
export function FoldThumb() {
  return (
    <span className={`${THUMB} relative`} aria-hidden="true">
      <span className="absolute right-0 top-0 h-[9px] w-[9px] bg-[linear-gradient(225deg,#e9edf2_50%,#cfd6df_50%)]" />
      <span className="flex flex-col gap-[2px] px-[6px] pt-[7px]">
        <span className="w-[54%] h-[4px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[38%] h-[1.5px] rounded-[1px] bg-[#55657a]" />
        <span className="flex gap-[2px] pt-[1px]">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-[3px] w-[20%] rounded-full border-[0.5px] border-solid border-(--t-grey)"
            />
          ))}
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="flex items-center gap-[2px]">
              <span className="h-[3px] w-[3px] flex-none bg-[linear-gradient(225deg,transparent_45%,#55657a_45%)]" />
              <span className="w-[32%] h-[2.5px] rounded-[1px] bg-(--t-ink)" />
            </span>
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[76%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}
