import { THUMB } from '../../thumbStyles.js';

/**
 * Clinic, at chooser scale.
 *
 * The name beside a tinted card of contact details, teal pill headings
 * trailing a hairline, and credentials as outlined badges.
 */
export function ClinicThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-center justify-between gap-[4px] pt-[7px] px-[6px]">
        <span className="flex flex-1 flex-col gap-[2px] min-w-0">
          <span className="w-[62%] h-[4px] rounded-[1px] bg-(--t-ink)" />
          <span className="w-[44%] h-[2px] rounded-[1px] bg-[#0b7a84]" />
        </span>
        <span className="flex w-[30%] flex-col gap-[2px] p-[2px] rounded-[2px] bg-[#e4f3f4]">
          <span className="w-[100%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
          <span className="w-[80%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="flex items-center gap-[3px] mt-[2px]">
              <span className="flex-none w-[24%] h-[4px] rounded-[2px] bg-[#cfe9eb]" />
              <span className="flex-1 h-[0.5px] bg-[#b9dfe2]" />
            </span>
            {i === 0 ? (
              <span className="flex gap-[2px]">
                <span className="w-[30%] h-[4px] rounded-[1px] border-[0.75px] border-solid border-[#0b7a84]" />
                <span className="w-[22%] h-[4px] rounded-[1px] border-[0.75px] border-solid border-[#0b7a84]" />
              </span>
            ) : (
              <>
                <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
                <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
              </>
            )}
          </span>
        ))}
      </span>
    </span>
  );
}
