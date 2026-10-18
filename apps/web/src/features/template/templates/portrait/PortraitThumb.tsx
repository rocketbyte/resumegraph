import { THUMB_PANELLED } from '../../thumbStyles.js';

/**
 * Portrait, at chooser scale.
 *
 * A grey sidebar the full height of the page, a large disc for the initials
 * at its head and the name in blue, beside a body whose headings open in a
 * filled tab.
 */
export function PortraitThumb() {
  return (
    <span className={THUMB_PANELLED} aria-hidden="true">
      <span className="flex flex-1 flex-col gap-[3px] items-end min-w-0 bg-[#e6e6e6] py-[7px] px-[5px]">
        <span className="w-[24px] h-[24px] flex-none border-0 rounded-[50%] self-center bg-(--t-grey)" />
        <span className="w-[70%] h-[4px] rounded-[1px] bg-[#14537f] self-start" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-grey)" />
        <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-grey) self-start" />
        <span className="w-full h-[2px] rounded-[1px] bg-(--t-grey)" />
      </span>
      <span className="flex flex-[1.7] flex-col gap-[3px] min-w-0 py-[7px] px-[5px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="w-[36%] h-[4px] mt-[2px] rounded-[1px] [background:linear-gradient(90deg,_#14537f_0_40%,_var(--t-ink)_40%)]" />
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
        ))}
      </span>
    </span>
  );
}
