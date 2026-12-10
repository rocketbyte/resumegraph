import { THUMB } from '../../thumbStyles.js';

/**
 * Keystone, at chooser scale.
 *
 * The name over a teal headline and a ruled contact line, then the core
 * competencies as checked items in three columns, each heading over a short
 * teal bar.
 */
export function KeystoneThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col gap-[2px] pt-[7px] px-[6px]">
        <span className="w-[58%] h-[4px] rounded-[1px] bg-[#1f2933]" />
        <span className="w-[40%] h-[2px] rounded-[1px] bg-[#0f766e]" />
        <span className="w-full h-[2px] mt-[1px] border-y-[0.5px] border-solid border-[#1f2933] [background:linear-gradient(var(--t-faint),var(--t-faint))_left_center/70%_1px_no-repeat]" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        <Heading />
        <span className="grid grid-cols-3 gap-x-[3px] gap-y-[2px]">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className="flex items-center gap-[1px]">
              <span className="flex-none w-[2.5px] h-[1.5px] border-l-[0.75px] border-b-[0.75px] border-solid border-[#0f766e] -rotate-45" />
              <span className="flex-1 h-[1.5px] rounded-[1px] bg-(--t-faint)" />
            </span>
          ))}
        </span>
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <Heading />
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[76%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}

function Heading() {
  return (
    <span className="flex flex-col gap-[1px] mt-[1px]">
      <span className="w-[34%] h-[2.5px] rounded-[1px] bg-[#1f2933]" />
      <span className="w-[10%] h-[1px] bg-[#0f766e]" />
    </span>
  );
}
