import { THUMB_PANELLED } from '../../thumbStyles.js';

/**
 * Haven, at chooser scale.
 *
 * The name and work history beside a pale lavender column with a rounded top
 * carrying the photo or initials and the supporting sections.
 */
export function HavenThumb() {
  return (
    <span className={THUMB_PANELLED} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] py-[7px] pl-[6px] pr-[4px]">
        <span className="w-[80%] h-[4px] rounded-[1px] bg-[#5b4b8a]" />
        <span className="w-[56%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <span className="w-[36%] h-[2px] rounded-[1px] border-b-[1px] border-solid border-[#c9bfe6] bg-[#5b4b8a]" />
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[78%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
      <span className="flex w-[34%] flex-col gap-[3px] rounded-tl-[8px] bg-[#f1edf9] px-[4px] pt-[7px]">
        <span className="h-[12px] w-[12px] rounded-[3px] bg-[#c9bfe6]" />
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[1.5px]">
            <span className="w-[60%] h-[2px] rounded-[1px] bg-[#5b4b8a]" />
            <span className="w-full h-[1.5px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[70%] h-[1.5px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}
