import { BrandMark } from '../../ui/index.js';
import { m } from '../../i18n/index.js';

/**
 * The signed-out panel: the brand and one sentence, on a warm ground.
 *
 * It used to carry a second pitch — three steps, a before-and-after and its
 * receipts — beside a form the visitor had already decided to fill in. The
 * landing page has made that case by now; this half only has to make the
 * moment feel welcoming, so it says one thing and leaves room around it.
 */
export function ValuePanel() {
  return (
    <section className="auth-value" aria-label="Resume Graph">
      <div className="auth-brand">
        <span className="auth-logo">
          <BrandMark />
        </span>
        <span className="auth-brand__text">
          <strong>Resume Graph</strong>
        </span>
      </div>

      <h1 className="auth-headline">
        {m.value_headline()}
        <em>{m.value_headline_em()}</em>
      </h1>
    </section>
  );
}
