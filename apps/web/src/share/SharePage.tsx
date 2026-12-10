import { useEffect, useRef, useState } from 'react';
import { IconArrowRight } from '@tabler/icons-react';
import { TemplateDocument, TemplateLocaleProvider } from '@resumekit/react';
import type { PublicResumeView } from '@resumegraph/core';
import { m, useLocale } from '../i18n/index.js';
import { landingUrl } from '../features/auth/landingUrl.js';
import { BrandMark } from '@/components/BrandMark';
import { VerifiedSkills } from './VerifiedSkills';
import { fetchPublicResume, type PublicResumeSource } from './load';

export type { PublicResumeSource } from './load';

/** Where a reader reports a page that abuses sharing: the terms' contact. */
const REPORT_ADDRESS = 'legal@resumegraph.io';

/**
 * The resume's own links are text its owner typed, on our domain: they open
 * apart from this page and vouch for nothing (`ugc nofollow`), and the site
 * they lead to learns nothing about where the reader came from.
 */
function markUserLinks(root: HTMLElement | null): void {
  root?.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
    a.target = '_blank';
    a.rel = 'ugc nofollow noopener noreferrer';
  });
}

/**
 * Whether this browser should count a view of the link now: not the owner's
 * own browser, and at most once a day. Kept in the reader's own storage, so
 * the server learns nothing about who read the resume. Storage blocked: count,
 * at most once per load.
 */
export function shouldCountView(linkId: string, now = new Date()): boolean {
  try {
    if (localStorage.getItem(`rg.share.own.${linkId}`)) return false;
    const key = `rg.share.seen.${linkId}`;
    const today = now.toISOString().slice(0, 10);
    if (localStorage.getItem(key) === today) return false;
    localStorage.setItem(key, today);
    return true;
  } catch {
    return true;
  }
}

type State =
  | { state: 'loading' }
  | { state: 'gone' }
  | { state: 'failed' }
  | { state: 'ready'; view: PublicResumeView };

/** A shared resume, read-only, as its owner designed it. */
export function SharePage({
  linkId,
  source = fetchPublicResume,
  initial,
}: {
  linkId: string;
  source?: PublicResumeSource;
  /** The first read, already in flight when the page code arrived. */
  initial?: Promise<PublicResumeView | null>;
}) {
  const locale = useLocale();
  const [state, setState] = useState<State>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const paper = useRef<HTMLDivElement>(null);
  const landing = `${landingUrl(locale)}?ref=share`;

  useEffect(() => {
    if (state.state === 'ready') markUserLinks(paper.current);
  }, [state]);

  useEffect(() => {
    let alive = true;
    // The entry's request for the first load; a retry asks again.
    (attempt === 0 && initial ? initial : source.get(linkId))
      .then((view) => {
        if (!alive) return;
        setState(view ? { state: 'ready', view } : { state: 'gone' });
        if (view) {
          document.title = view.resume.name;
          /* After it rendered, and never on the page's critical path. */
          if (shouldCountView(linkId)) {
            void source.countView(linkId).catch(() => undefined);
          }
        }
      })
      .catch(() => alive && setState({ state: 'failed' }));
    return () => {
      alive = false;
    };
  }, [linkId, source, attempt, initial]);

  return (
    <TemplateLocaleProvider locale={locale}>
      {/* The product's own ground (`bg-ground` on body), under a bar that
          says where the page came from and how to make one. */}
      <div className="flex min-h-svh flex-col">
        <header className="sticky top-0 z-10 border-b border-(--color-border) bg-(--color-surface)/80 backdrop-blur-md print:hidden">
          <div className="mx-auto flex w-[min(100%-2rem,8.5in)] items-center justify-between gap-(--space-3) py-(--space-3)">
            <a
              href={landing}
              className="flex min-w-0 items-center gap-2 text-(--color-text) no-underline"
            >
              <span className="text-xs text-(--color-text-muted) max-[30rem]:hidden">
                {m.share_page_made_with()}
              </span>
              <span className="size-7 shrink-0">
                <BrandMark />
              </span>
              <span className="truncate font-heading text-[15px] font-semibold tracking-[-0.01em]">
                Resume Graph
              </span>
            </a>
            <a
              href={landing}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground no-underline shadow-[0_6px_16px_-8px_var(--color-accent)] hover:bg-primary/90"
            >
              {m.share_page_cta()}
              <IconArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </header>

        <main className="flex flex-1 flex-col items-center px-(--space-4) py-(--space-8) max-[40rem]:px-(--space-2) max-[40rem]:py-(--space-4) print:p-0">
          {state.state === 'ready' && (
            <VerifiedSkills
              scores={state.view.assessments ?? []}
              locale={locale}
            />
          )}
          {state.state === 'ready' && (
            /* Sized like the preview's page. No paper of its own: the
               document draws its sheets, and a card behind them showed
               through the gap between pages. */
            <div ref={paper} className="w-[min(100%,8.5in)]">
              <TemplateDocument
                resume={state.view.resume}
                presentation={state.view.presentation}
                /* Decided by the server from the owner's plan (#169). */
                watermarks={state.view.watermarks}
                shrinkToFit
              />
            </div>
          )}
          {state.state === 'loading' && (
            <div
              className="aspect-[8.5/11] w-[min(100%,8.5in)] animate-pulse rounded-(--radius-xl) bg-(--color-surface)"
              aria-hidden="true"
            />
          )}
          {state.state === 'gone' && (
            <div className="m-auto flex max-w-md flex-col items-center gap-(--space-2) rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) p-(--space-8) text-center">
              <h1 className="m-0 text-xl font-semibold">
                {m.share_page_unavailable_title()}
              </h1>
              <p className="m-0 text-(--color-text-muted)">
                {m.share_page_unavailable_text()}
              </p>
            </div>
          )}
          {state.state === 'failed' && (
            <div
              className="m-auto flex flex-col items-center gap-(--space-3) rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) p-(--space-8)"
              role="alert"
            >
              <p className="m-0">{m.share_page_failed()}</p>
              <button
                type="button"
                className="cursor-pointer rounded-full border border-(--color-border-strong) bg-(--color-surface) px-(--space-4) py-(--space-2) font-medium"
                onClick={() => {
                  setState({ state: 'loading' });
                  setAttempt((a) => a + 1);
                }}
              >
                {m.share_page_retry()}
              </button>
            </div>
          )}
        </main>

        <footer className="flex flex-wrap items-center justify-center gap-x-(--space-3) gap-y-1 px-(--space-4) pb-(--space-6) text-xs text-(--color-text-muted) print:hidden">
          <span>{m.share_page_note()}</span>
          <span aria-hidden="true">·</span>
          <a
            href={`mailto:${REPORT_ADDRESS}?subject=${encodeURIComponent(
              `${m.share_page_report_subject()} (${linkId})`,
            )}`}
            className="text-inherit underline underline-offset-2 hover:text-(--color-text)"
          >
            {m.share_page_report()}
          </a>
        </footer>
      </div>
    </TemplateLocaleProvider>
  );
}
