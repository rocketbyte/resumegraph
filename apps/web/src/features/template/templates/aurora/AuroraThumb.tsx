import { THUMB } from '../../thumbStyles.js';

const GRADIENT = 'bg-[linear-gradient(110deg,#4f46e5,#9333ea_55%,#ec4899)]';

/**
 * Aurora, at chooser scale.
 *
 * A gradient band carrying the name and contact details in white, headings
 * opened by a small gradient pill, and dates in soft tinted pills.
 */
export function AuroraThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span
        className={`flex flex-col gap-[2px] px-[6px] pt-[6px] pb-[5px] ${GRADIENT}`}
      >
        <span className="w-[56%] h-[4px] rounded-[1px] bg-white" />
        <span className="w-[36%] h-[2px] rounded-[1px] bg-[rgb(255_255_255_/_75%)]" />
        <span className="w-[70%] h-[1.5px] rounded-[1px] bg-[rgb(255_255_255_/_55%)]" />
      </span>
      <span className="flex flex-1 gap-[4px] py-[5px] px-[5px]">
        <span className="flex flex-1 flex-col gap-[3px] min-w-0">
          {[0, 1, 2].map((i) => (
            <span key={i} className="flex flex-col gap-[2px]">
              <Heading />
              <span className="flex items-center justify-between gap-[2px]">
                <span className="w-[48%] h-[2px] rounded-[1px] bg-(--t-ink)" />
                <span className="w-[22%] h-[3px] rounded-full bg-[#e0defb]" />
              </span>
              <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            </span>
          ))}
        </span>
        <span className="flex w-[32%] flex-col gap-[3px]">
          {[0, 1].map((i) => (
            <span key={i} className="flex flex-col gap-[2px]">
              <Heading />
              <span className="w-[86%] h-[2px] rounded-[1px] bg-(--t-faint)" />
              <span className="w-[64%] h-[2px] rounded-[1px] bg-(--t-faint)" />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

function Heading() {
  return (
    <span className="flex items-center gap-[2px] mt-[1px]">
      <span
        className={`flex-none w-[6px] h-[2.5px] rounded-full ${GRADIENT}`}
      />
      <span className="w-[46%] h-[2.5px] rounded-[1px] bg-[#1e1b2e]" />
    </span>
  );
}
