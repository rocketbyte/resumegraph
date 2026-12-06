import { THUMB } from '../../thumbStyles.js';

/**
 * Blueprint, at chooser scale.
 *
 * A blueprint-blue title block ruled with a fine grid and divided into cells,
 * and headings carrying a dimension line ticked at both ends.
 */
export function BlueprintThumb() {
  return (
    <span className={THUMB} aria-hidden="true">
      <span className="flex flex-col mt-[6px] mx-[5px] border-[1px] border-solid border-[#173c6d] bg-[#1f4e8c] [background-image:linear-gradient(rgb(255_255_255_/_10%)_0.5px,transparent_0.5px),linear-gradient(90deg,rgb(255_255_255_/_10%)_0.5px,transparent_0.5px)] [background-size:4px_4px]">
        <span className="flex">
          <span className="flex flex-1 p-[3px]">
            <span className="w-[80%] h-[3.5px] rounded-[1px] bg-[#ffffff]" />
          </span>
          <span className="flex w-[40%] items-center p-[3px] border-l-[0.5px] border-solid border-[rgb(255_255_255_/_55%)]">
            <span className="w-[90%] h-[1.5px] rounded-[1px] bg-[rgb(255_255_255_/_80%)]" />
          </span>
        </span>
        <span className="flex border-t-[0.5px] border-solid border-[rgb(255_255_255_/_55%)]">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="flex flex-1 p-[2px] border-l-[0.5px] border-solid border-[rgb(255_255_255_/_55%)] first:border-l-0"
            >
              <span className="w-[80%] h-[1.5px] rounded-[1px] bg-[rgb(255_255_255_/_80%)]" />
            </span>
          ))}
        </span>
      </span>
      <span className="flex flex-1 gap-[4px] py-[5px] px-[5px]">
        {[1.6, 1].map((grow, c) => (
          <span
            key={c}
            className="flex flex-col gap-[3px] min-w-0"
            style={{ flex: grow }}
          >
            {[0, 1].map((i) => (
              <span key={i} className="flex flex-col gap-[2px]">
                <span className="flex items-center gap-[2px] mt-[2px]">
                  <span className="w-[34%] h-[2px] rounded-[1px] bg-[#1f4e8c] flex-none" />
                  <span className="flex-1 h-[3px] border-x-[0.5px] border-solid border-[#1f4e8c] [background:linear-gradient(#1f4e8c,#1f4e8c)_center/100%_0.5px_no-repeat]" />
                </span>
                <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
                <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
