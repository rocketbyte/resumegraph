import type { ReactNode } from 'react';
import { SpaceHandle } from './SpaceHandle.js';
import { useSpace, type SpaceTarget } from './spacing-context.js';
import './spacing.css';

export interface SpacedBlockProps {
  /** The gap this owns — a named section, or one entry by its path. */
  target: SpaceTarget;
  /** What the gap sits above, for the control's accessible name. */
  label: string;
  children: ReactNode;
}

/**
 * A block of the document, with the space above it and the control for it.
 *
 * A WRAPPER, and that is the whole point of this component. The space used to
 * be padding on the block itself, which is a different thing that happens to
 * look the same at rest: a role's own box grew, so its selection outline grew
 * with it and the gap became part of the entry rather than part of the document
 * between two entries. Spacing is structural. It belongs to the page, above the
 * component, not inside it — so it is held here, by an element the component
 * knows nothing about, and the component renders at exactly the size it always
 * did.
 *
 * The wrapper is deliberately featureless: no background, no border, no
 * outline, nothing that could make its padding visible as anything but space.
 *
 * It is also NOT a `[data-block]`. The paginator collects blocks and rewrites
 * their inline `margin-top` to push them onto the next sheet; keeping the space
 * on a plain parent means the two never touch — the block inside still has its
 * margin free, and the space is simply part of where the block naturally sits.
 *
 * Nothing is rendered around a document that is only being READ and carries no
 * space: no wrapper, no attribute, no handle. A résumé stored before this
 * existed reaches the export renderer as exactly the DOM it always produced.
 */
export function SpacedBlock({ target, label, children }: SpacedBlockProps) {
  const { steps, adjustable } = useSpace(target);

  if (!adjustable && steps === 0) return <>{children}</>;

  return (
    <div
      className="tpl-gap"
      data-spaced={steps > 0 ? '' : undefined}
      style={
        steps > 0
          ? ({ '--tpl-space-steps': steps } as React.CSSProperties)
          : undefined
      }
    >
      {adjustable ? <SpaceHandle target={target} label={label} /> : null}
      {children}
    </div>
  );
}
