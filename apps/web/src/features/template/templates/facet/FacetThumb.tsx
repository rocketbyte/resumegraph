import { cn } from '@/lib/utils';
import { THUMB } from '../../thumbStyles.js';

/**
 * Facet, at chooser scale.
 *
 * Navy and gold facets in the top corner, the name in condensed capitals over
 * a gold tag, and slanted navy tab headings trailing a gold rule.
 */
export function FacetThumb() {
  return (
    <span className={cn(THUMB, 'relative')} aria-hidden="true">
      <span className="absolute top-0 right-0 w-[34%] h-[20%] bg-[#f2a900] [clip-path:polygon(0_0,14%_0,100%_86%,100%_100%)]" />
      <span className="absolute top-0 right-0 w-[28%] h-[16%] bg-[#13294b] [clip-path:polygon(0_0,100%_0,100%_100%)]" />
      <span className="flex flex-col gap-[2px] pt-[7px] px-[6px] pr-[34%]">
        <span className="w-[90%] h-[4.5px] rounded-[1px] bg-(--t-ink)" />
        <span className="w-[70%] h-[3px] bg-[#f2a900] [clip-path:polygon(8%_0,100%_0,92%_100%,0_100%)]" />
      </span>
      <span className="flex flex-1 flex-col gap-[3px] py-[5px] px-[6px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex flex-col gap-[3px] w-full">
            <span className="flex items-center gap-[3px] mt-[2px]">
              <span className="flex-none w-[26%] h-[4px] bg-[#13294b] [clip-path:polygon(12%_0,100%_0,88%_100%,0_100%)]" />
              <span className="flex-1 h-[1px] bg-[#f2a900]" />
            </span>
            <span className="w-[100%] h-[2px] rounded-[1px] bg-(--t-faint)" />
            <span className="w-[72%] h-[2px] rounded-[1px] bg-(--t-faint) self-start" />
          </span>
        ))}
      </span>
    </span>
  );
}
