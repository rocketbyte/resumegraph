import { THUMB } from '../../thumbStyles.js';

/**
 * Duo, at chooser scale.
 *
 * The name and headline reversed out of a deep navy block beside contact lines
 * on a pale one, headings underlined in two weights, and achievements in two
 * columns.
 */
export function DuoThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex h-[20px]">
        <span className="flex w-[60%] flex-col justify-center gap-[2px] px-[5px] bg-[#14284b]">
          <span className="w-[80%] h-[4px] rounded-[1px] bg-white" />
          <span className="w-[54%] h-[2px] rounded-[1px] bg-[rgb(255_255_255_/_70%)]" />
        </span>
        <span className="flex flex-1 flex-col justify-center gap-[1.5px] px-[4px] bg-[#eef1f6]">
          {[90, 70, 80].map((w) => (
            <span
              key={w}
              className="h-[1.5px] rounded-[1px] bg-[#14284b] opacity-60"
              style={{ width: `${w}%` }}
            />
          ))}
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <Heading />
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[74%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
        <Heading />
        <span className="grid grid-cols-2 gap-x-[3px] gap-y-[2px]">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-[2px] rounded-[1px] bg-(--t-faint)" />
          ))}
        </span>
      </span>
    </span>
  );
}

function Heading() {
  return (
    <span className="flex flex-col gap-[0.5px] mt-[1px]">
      <span className="w-[34%] h-[2.5px] rounded-[1px] bg-[#14284b]" />
      <span className="relative w-full h-[1.5px]">
        <span className="absolute inset-x-0 bottom-0 h-[0.5px] bg-(--t-faint)" />
        <span className="absolute left-0 bottom-0 w-[22%] h-[1.5px] bg-[#14284b]" />
      </span>
    </span>
  );
}
