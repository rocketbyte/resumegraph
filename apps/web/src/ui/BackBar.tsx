import { Icon } from './Icon.js';
import { m } from '../i18n/index.js';

export interface BackBarProps {
  /** What leaving does. The caller decides where "back" goes. */
  onBack: () => void;
  /** The control's label. "Back" unless a screen has somewhere specific to name. */
  label?: string;
}

/**
 * The way out of a page rendered WITHOUT the app's rail.
 *
 * A chromeless screen — the plan decision, the checkout that follows it — has
 * no sidebar, which means this is the only way off it that is not the
 * browser's own. That is the whole argument for how prominent it is: it is not
 * a decorative chevron, it is the replacement for every navigation affordance
 * the page gave up.
 *
 * Shared rather than copied because the pages that need it are the steps of one
 * flow. When the control differed slightly between two screens of the same
 * purchase, the difference read as an accident — and a back button that moves
 * or changes shape between two consecutive screens is one the eye has to find
 * twice.
 */
export function BackBar({ onBack, label = m.common_back() }: BackBarProps) {
  return (
    <div className="ui-backbar">
      <button type="button" className="ui-backbar__btn" onClick={onBack}>
        <Icon name="arrow_back" size={18} />
        {label}
      </button>
    </div>
  );
}
