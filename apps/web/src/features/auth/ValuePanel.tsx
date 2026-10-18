import { m, useLocale } from '../../i18n/index.js';
import { landingUrl } from './landingUrl.js';
import { IconCheck } from '@tabler/icons-react';
import { BrandMark } from '@/components/BrandMark';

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
    <section className="auth-value" aria-label="Resume Graph">
      {/* Back to the landing page, in the language on screen. */}
      <a className="auth-brand" href={landingUrl(locale)}>
        <span className="auth-logo">
          <BrandMark />
        </span>
        <span className="auth-brand__text">
          <strong>Resume Graph</strong>
        </span>
      </a>

      <h1 className="auth-headline">
        {m.value_headline()}
        <em>{m.value_headline_em()}</em>
      </h1>

      {/*
        Two resume pages, the front one matched: the product in one picture,
        with no words to read. Decoration, so hidden from assistive tech.
      */}
      <div className="auth-art" aria-hidden="true">
        <div className="auth-art__page auth-art__page--back">
          <span className="auth-art__name" />
          <span />
          <span />
          <span className="auth-art__short" />
        </div>
        <div className="auth-art__page auth-art__page--front">
          <span className="auth-art__name" />
          <span className="auth-art__role" />
          <span />
          <span className="auth-art__hit" />
          <span />
          <span className="auth-art__hit" />
          <span className="auth-art__short" />
        </div>
        <span className="auth-art__badge">
          <IconCheck size={18} />
        </span>
      </div>
    </section>
  );
}
