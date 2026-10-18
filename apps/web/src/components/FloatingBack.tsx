import { Link } from 'react-router-dom';
import { m } from '../i18n/index.js';
import { IconArrowLeft } from '@tabler/icons-react';

export interface FloatingBackProps {
  /** Where leaving goes. The screen decides; this only carries you there. */
  to: string;
  /** What the destination is called — the label, and the accessible name. */
  label: string;
}

/**
 * The way out of the EDITOR, pinned so it cannot scroll away.
 *
 * The editor leads with the DOCUMENT — its own notes record a second "back"
 * link being removed from its header on exactly that reasoning, and they were
 * right to remove it: it was a band of chrome above the thing the page exists
 * to show.
 *
 * What that left is a page whose only exit is the rail, and the rail collapses
 * to 5rem. On a resume long enough to scroll — which is every resume — a
 * candidate two pages down has the document, the panel, and no visible way back
 * to the resume they were editing.
 *
 * One caller, and kept as a component rather than inlined: it is a fixed
 * element positioned against a shell token, which is a thing to get right once
 * and read in one place, not markup to scan past in the middle of a screen that
 * is already about something else. The props stay because the label is what
 * makes its accessible name name a destination.
 *
 * So it is FIXED rather than in the flow. In the flow it would be the header
 * band again, and it would be at the top of a page nobody is looking at the top
 * of. Fixed, it costs the document no height at all and is in the same place at
 * every scroll position.
 *
 * ## Where it sits, and why that is arithmetic rather than a number
 *
 * Docked to the rail's trailing edge, the way `.shell__rail-toggle` already is:
 * `--sidebar-w` is not private to the sidebar — the shell grid, the drawer and
 * the editor all resolve against it, and collapsing the rail redeclares that
 * token. So `left` tracks it and the control travels with the rail instead of
 * needing a second value that would have to be kept in step.
 *
 * Near the TOP rather than the middle, because the middle is taken: the rail's
 * own collapse handle is centred on that edge, and two controls on one seam at
 * one height is a coin toss about which one you pressed.
 */
export function FloatingBack({ to, label }: FloatingBackProps) {
  return (
    <Link
      to={to}
      className="fixed z-45 top-[calc(var(--app-frame)_+_var(--space-5))] left-[calc(var(--app-frame)_+_var(--sidebar-w)_+_var(--space-6))] inline-flex items-center gap-(--space-2) text-(length:--text-sm) font-semibold text-(--color-text-muted) no-underline whitespace-nowrap bg-(--color-surface) border border-(--color-border) rounded-(--radius-full) shadow-(--shadow-md) [transition:color_var(--dur-fast)_var(--ease-out),_border-color_var(--dur-fast)_var(--ease-out),_transform_var(--dur-fast)_var(--ease-out)] pt-(--space-2) pr-(--space-4) pb-(--space-2) pl-(--space-3) motion-safe:[transition:color_var(--dur-fast)_var(--ease-out),_border-color_var(--dur-fast)_var(--ease-out),_transform_var(--dur-fast)_var(--ease-out),_left_var(--dur-base)_var(--ease-out)] hover:text-(--color-accent) hover:border-(--color-accent) hover:[transform:translateX(-2px)] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[2px] max-[60rem]:left-(--app-frame) max-[60rem]:p-(--space-2) max-[56.25rem]:top-(--space-4) max-[56.25rem]:left-[calc(var(--space-4)_+_2.5rem_+_var(--space-2))] print:[display:none_!important] in-data-guest:left-(--space-5)!"
      /* Named for the destination, not "Back": a page of these announces
         itself identically otherwise, and the browser's own back button is
         already the control that means "wherever I was". */
      aria-label={m.back_to({ label })}
      title={m.back_to({ label })}
    >
      <IconArrowLeft size={18} />
      <span className="max-[60rem]:absolute max-[60rem]:w-[1px] max-[60rem]:h-[1px] max-[60rem]:overflow-hidden max-[60rem]:[clip-path:inset(50%)]">
        {label}
      </span>
    </Link>
  );
}
