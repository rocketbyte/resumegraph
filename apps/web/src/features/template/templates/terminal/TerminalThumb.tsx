import { THUMB } from '../../thumbStyles.js';

/**
 * Terminal, at chooser scale.
 *
 * The name after a green prompt, the contact details in a tinted code block,
 * and lowercase green headings closed by a dashed rule.
 */
export function TerminalThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-center gap-[3px] pt-[7px] px-[6px]">
        <span className="w-[3px] h-[4px] bg-[#16a34a] [clip-path:polygon(0_0,100%_50%,0_100%)]" />
        <span className="w-[50%] h-[4px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[3px] h-[5px] bg-[#16a34a]" />
      </span>
      <span className="flex flex-col gap-[2px] mx-[6px] mt-[4px] py-[3px] px-[3px] border-l-[2px] border-solid border-[#16a34a] bg-[#eef5f0]">
        <span className="w-[80%] h-[1.5px] rounded-[1px] bg-(--t-grey)" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="flex items-center gap-[3px] mt-[2px]">
              <span className="w-[22%] h-[2px] rounded-[1px] bg-[#16a34a] flex-none" />
              <span className="flex-1 border-t-[1px] border-dashed border-[#9fd5b0]" />
            </span>
            <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
        ))}
      </span>
    </span>
  );
}
