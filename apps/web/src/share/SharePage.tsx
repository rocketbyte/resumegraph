import { useEffect, useState } from 'react';
import { TemplateDocument, TemplateLocaleProvider } from '@resumekit/react';
import type { PublicResumeView } from '@resumegraph/core';
import { m, useLocale } from '../i18n/index.js';
import { landingUrl } from '../features/auth/landingUrl.js';

/**
 * How the share page reaches the API. Injected so a test fakes the boundary;
 * the real one is a plain `fetch`, with no sign-in and no SDK (#142).
 */
export interface PublicResumeSource {
  /** The shared resume, or null when the link is revoked or unknown. */
  get(linkId: string): Promise<PublicResumeView | null>;
  countView(linkId: string): Promise<void>;
}

const API = import.meta.env.VITE_API_BASE_URL ?? '';

export const fetchPublicResume: PublicResumeSource = {
  async get(linkId) {
    const res = await fetch(
      `${API}/public/resumes/${encodeURIComponent(linkId)}`,
    );
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`request failed: ${res.status}`);
    return (await res.json()) as PublicResumeView;
  },
  async countView(linkId) {
    await fetch(`${API}/public/resumes/${encodeURIComponent(linkId)}/views`, {
      method: 'POST',
    });
  },
};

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
}: {
  linkId: string;
  source?: PublicResumeSource;
}) {
  const locale = useLocale();
  const [state, setState] = useState<State>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    source
      .get(linkId)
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
  }, [linkId, source, attempt]);

  return (
    <TemplateLocaleProvider locale={locale}>
      <div className="flex min-h-svh flex-col items-center gap-(--space-6) bg-(--color-canvas-sunken) px-(--space-4) py-(--space-8) print:bg-transparent print:p-0">
        <main className="flex w-full max-w-[860px] flex-1 flex-col items-center">
          {state.state === 'ready' && (
            <div className="w-full rounded-(--radius-xl) bg-white shadow-[0_2px_4px_oklch(0.4_0.03_60/0.05),0_26px_60px_-30px_oklch(0.4_0.03_60/0.35)] print:shadow-none">
              <TemplateDocument
                resume={state.view.resume}
                presentation={state.view.presentation}
                shrinkToFit
              />
            </div>
          )}
          {state.state === 'gone' && (
            <div className="m-auto flex max-w-md flex-col gap-(--space-2) text-center">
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
              className="m-auto flex flex-col items-center gap-(--space-3)"
              role="alert"
            >
              <p className="m-0">{m.share_page_failed()}</p>
              <button
                type="button"
                className="cursor-pointer rounded-(--radius-lg) border bg-(--color-surface) px-(--space-4) py-(--space-2) font-medium"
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
        <footer className="print:hidden">
          <a
            href={`${landingUrl(locale)}?ref=share`}
            className="text-sm text-(--color-text-muted) no-underline hover:text-(--color-accent)"
          >
            {m.share_page_made_with()}
          </a>
        </footer>
      </div>
    </TemplateLocaleProvider>
  );
}
