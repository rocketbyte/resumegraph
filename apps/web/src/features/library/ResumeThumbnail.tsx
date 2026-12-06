import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  asResumeObject,
  DEFAULT_TEMPLATE_ID,
  type RunView,
} from '@resumegraph/core';
import {
  DocumentPresentationProvider,
  DocumentSpacingProvider,
  TEMPLATE_RENDERERS,
  presentedResume,
} from '@resumekit/react';
import '@resumekit/react/document.css';
import { createResumeClient, type ResumeClient } from '../../api.js';
import { savingData, thumbnailRun } from './thumbnailCache.js';

/**
 * A library card's picture of the resume itself (`library-real-thumbnails`):
 * its first page, drawn by its template with the owner's edits, style and
 * photo, scaled to the card.
 *
 * The listing carries no resume text, and still does not. The card fetches
 * its one resume — through the read the editor already makes — only once it is
 * on screen, so a library of fifty resumes fetches the handful in view; once
 * per version of it (`thumbnailCache.ts`); and not at all
 * when the browser is saving data. The document is drawn here in the owner's
 * browser: nothing is rasterized, stored or sent anywhere.
 *
 * Decoration: `aria-hidden` and `inert`, so the resume is neither announced
 * nor reachable inside a card whose title link already opens it. Renders
 * nothing until it has drawn, so the template drawing beneath it stays the
 * picture while it loads, and for good when the resume cannot be read.
 *
 * Loaded lazily by `DocumentCard`: the library paints its cards before the
 * templates arrive.
 */
export default function ResumeThumbnail({
  runId,
  version,
  client,
}: {
  runId: string;
  /** The listing's `updated_at`: a new one reads the resume again. */
  version?: string;
  client?: Pick<ResumeClient, 'getRun'>;
}) {
  const api = useMemo(() => client ?? createResumeClient(), [client]);
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [run, setRun] = useState<RunView | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined' || savingData())
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      // A little ahead of the scroll, so a card arrives drawn.
      { rootMargin: '200px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let alive = true;
    thumbnailRun(runId, version, (id) => api.getRun(id))
      .then((view) => alive && setRun(view))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [visible, runId, version, api]);

  return (
    <div ref={box} className="absolute inset-0" aria-hidden="true" inert>
      {run?.result && <Page run={run as FinishedRun} />}
    </div>
  );
}

type FinishedRun = RunView & Required<Pick<RunView, 'result'>>;

function Page({ run }: { run: FinishedRun }) {
  const frame = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const presentation = run.presentation;
  const { Document } =
    TEMPLATE_RENDERERS[presentation?.template_id ?? DEFAULT_TEMPLATE_ID];
  const resume = presentedResume(
    asResumeObject(run.result.resume_object),
    presentation?.edits ?? [],
  );

  /* The page keeps its own width — the template's paper — and is scaled to
     the card as a whole, so it is the same layout the editor shows, smaller. */
  useLayoutEffect(() => {
    const outer = frame.current;
    const inner = page.current;
    if (!outer || !inner) return;
    const fit = () => {
      const width = inner.offsetWidth;
      if (width > 0) setScale(outer.clientWidth / width);
    };
    fit();
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    observer?.observe(outer);
    return () => observer?.disconnect();
  }, []);

  return (
    <div
      ref={frame}
      className="tpl-editor tpl-editor--static absolute inset-0 overflow-hidden bg-white transition-opacity duration-(--dur-base) ease-(--ease-out) motion-reduce:transition-none"
      style={{ opacity: scale ? 1 : 0 }}
    >
      <div
        ref={page}
        className="w-max origin-top-left"
        style={{ transform: `scale(${scale || 1})` }}
      >
        <DocumentPresentationProvider
          style={presentation?.style}
          formats={presentation?.formats}
          language={presentation?.language}
          photo={presentation?.photo}
        >
          <DocumentSpacingProvider
            value={{ sections: presentation?.section_spacing }}
          >
            <Document resume={resume} />
          </DocumentSpacingProvider>
        </DocumentPresentationProvider>
      </div>
    </div>
  );
}
