import { m, useLocale } from '../../i18n/index.js';
import { landingUrl } from './landingUrl.js';
import { IconCheck } from '@tabler/icons-react';
import { BrandMark } from '@/components/BrandMark';
import { cn } from '@/lib/utils';

/* Two resume pages, drawn in lines: the product in one picture. */
const ART_PAGE =
  'absolute flex h-[18.5rem] w-[14.5rem] flex-col gap-[0.7rem] rounded-[1.1rem] border border-[rgba(16,20,24,0.06)] bg-white px-[1.4rem] py-[1.6rem]';
const ART_LINE = 'block h-[0.45rem] rounded-(--radius-full) bg-[#e7ebf2]';
const ART_NAME = cn(ART_LINE, 'mb-[0.2rem] h-[0.8rem] w-[55%] bg-[#c9d2e0]');
const ART_SHORT = cn(ART_LINE, 'w-[60%]');
const ART_HIT = cn(
  ART_LINE,
  'h-[0.75rem] rounded-[0_0.3rem_0.3rem_0] bg-transparent bg-[linear-gradient(90deg,#0c6ade_0_3px,#edf4fe_3px)]',
);

/**
 * The signed-out panel: the brand and one sentence, on a warm ground.
 *
 * It used to carry a second pitch — three steps, a before-and-after and its
 * receipts — beside a form the visitor had already decided to fill in. The
 * landing page has made that case by now; this half only has to make the
 * moment feel welcoming, so it says one thing and leaves room around it.
 */
export function ValuePanel() {
  const locale = useLocale();
  return (
    <section
      className="flex w-full max-w-[34rem] flex-col pb-[10rem] motion-safe:*:animate-auth-rise motion-safe:[&>*:nth-child(2)]:[animation-delay:80ms] [@media(max-height:680px)]:pb-0"
      aria-label="Resume Graph"
    >
      {/* Back to the landing page, in the language on screen. */}
      <a
        className="group/brand relative z-1 flex items-center gap-(--space-3) self-start rounded-(--radius-md) no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-focus-ring)"
        href={landingUrl(locale)}
      >
        <span className="grid size-9 flex-none place-items-center [&_svg]:size-full">
          <BrandMark />
        </span>
        <span>
          <strong className="font-heading text-(length:--text-lg) font-bold tracking-(--tracking-snug) whitespace-nowrap text-(--band-ink) group-hover/brand:text-[#0c6ade]">
            Resume Graph
          </strong>
        </span>
      </a>

      <h1 className="relative z-1 my-auto max-w-[15ch] font-heading text-[length:clamp(2.2rem,3.8vw,3.25rem)] leading-[1.1] font-bold tracking-[-0.035em] text-balance text-(--band-ink)">
        {m.value_headline()}
        <em className="mt-[0.15em] block font-medium text-(--band-accent) not-italic">
          {m.value_headline_em()}
        </em>
      </h1>

      {/*
        Two resume pages, the front one matched: the product in one picture,
        with no words to read. Decoration, so hidden from assistive tech.
      */}
      <div
        className="pointer-events-none absolute right-[2.25rem] -bottom-[3rem] h-[24rem] w-[21rem] [@media(max-height:680px)]:hidden"
        aria-hidden="true"
      >
        <div
          className={cn(
            ART_PAGE,
            'top-[2.5rem] left-0 rotate-[-8deg] opacity-75 shadow-[0_20px_40px_-30px_rgba(16,20,24,0.35)]',
          )}
        >
          <span className={ART_NAME} />
          <span className={ART_LINE} />
          <span className={ART_LINE} />
          <span className={ART_SHORT} />
        </div>
        <div
          className={cn(
            ART_PAGE,
            'top-0 left-[4.5rem] rotate-[5deg] shadow-[0_30px_60px_-32px_rgba(16,20,24,0.4)]',
          )}
        >
          <span className={ART_NAME} />
          <span
            className={cn(
              ART_LINE,
              'mb-[0.6rem] w-[35%] bg-[rgba(12,106,222,0.35)]',
            )}
          />
          <span className={ART_LINE} />
          <span className={ART_HIT} />
          <span className={ART_LINE} />
          <span className={ART_HIT} />
          <span className={ART_SHORT} />
        </div>
        <span className="absolute -top-[1rem] left-[16.5rem] grid size-11 place-items-center rounded-(--radius-full) bg-[#0c6ade] text-white shadow-[0_10px_24px_-10px_rgba(12,106,222,0.7)]">
          <IconCheck size={18} />
        </span>
      </div>
    </section>
  );
}
