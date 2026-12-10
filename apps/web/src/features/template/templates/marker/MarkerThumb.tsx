import { THUMB } from '../../thumbStyles.js';

/**
 * Marker, at chooser scale.
 *
 * The name and every heading swiped with an amber highlighter behind the
 * words, the contact lines stacked flush right, and skills as underlined tags.
 */
export function MarkerThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-start justify-between gap-[4px] pt-[7px] px-[6px]">
        <span className="relative w-[50%] h-[5px]">
          <span className="absolute inset-x-[-1px] bottom-0 h-[3px] rounded-[1px] bg-[#fcd9a1]" />
          <span className="absolute left-0 top-[0.5px] w-full h-[3.5px] rounded-[1px] bg-[#23263a]" />
        </span>
        <span className="flex w-[28%] flex-col items-end gap-[1.5px]">
          {[90, 70, 80].map((w) => (
            <span
              key={w}
              className="h-[1.5px] rounded-[1px] bg-(--t-grey)"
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
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
        <Heading />
        <span className="flex flex-wrap gap-[2px]">
          {[22, 30, 18, 26, 20].map((w, i) => (
            <span
              key={i}
              className="h-[2px] border-b-[0.75px] border-solid border-[#d97706] bg-(--t-faint)"
              style={{ width: `${w}%` }}
            />
          ))}
        </span>
      </span>
    </span>
  );
}

function Heading() {
  return (
    <span className="relative w-[34%] h-[4px] mt-[1px]">
      <span className="absolute inset-x-[-1px] bottom-0 h-[2.5px] rounded-[1px] bg-[#fcd9a1]" />
      <span className="absolute left-0 top-[0.5px] w-full h-[2.5px] rounded-[1px] bg-[#23263a]" />
    </span>
  );
}
