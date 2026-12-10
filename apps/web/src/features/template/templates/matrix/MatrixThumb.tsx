import { THUMB } from '../../thumbStyles.js';

/**
 * Matrix, at chooser scale.
 *
 * The name at the left, contact lines stacked flush right over a heavy blue
 * rule, and technical skills early as a striped matrix of one category a row.
 */
export function MatrixThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex items-end justify-between gap-[4px] mx-[6px] pt-[7px] pb-[3px] border-b-[2px] border-solid border-[#1d5fd1]">
        <span className="flex w-[54%] flex-col gap-[2px]">
          <span className="w-full h-[4px] rounded-[1px] bg-[#17202c]" />
          <span className="w-[66%] h-[2px] rounded-[1px] bg-[#1d5fd1]" />
        </span>
        <span className="flex w-[30%] flex-col items-end gap-[1.5px]">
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
        <Heading />
        <span className="flex flex-col">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="flex items-center gap-[3px] px-[1px] py-[1px] even:bg-[#f1f4f8] odd:bg-white"
            >
              <span className="w-[22%] h-[1.5px] rounded-[1px] bg-[#17202c]" />
              <span className="flex-1 h-[1.5px] rounded-[1px] bg-(--t-faint)" />
            </span>
          ))}
        </span>
        {[0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-[2px]">
            <Heading />
            <span className="w-full h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint)" />
          </span>
        ))}
      </span>
    </span>
  );
}

function Heading() {
  return (
    <span className="w-[32%] h-[2.5px] mt-[1px] rounded-[1px] bg-[#1d5fd1]" />
  );
}
