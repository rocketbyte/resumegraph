import {
  isAppendEdit,
  isSectionEdit,
  type ResumeEdits,
} from '@resumegraph/core';
import { IconPlus, IconX } from '@tabler/icons-react';
import { m } from '../../i18n/index.js';

/**
 * Adding a section, in the document: after the last page, which is where a new
 * section appears.
 *
 * It used to sit at the foot of the rail, under the typography — a control that
 * changes the resume's STRUCTURE among controls that change how it LOOKS, a long
 * scroll away from the place its result lands. The rail now holds only the look.
 *
 * Still one NAMED ACTION, not a palette or a drop target: the set of documents a
 * candidate can produce stays exactly the set the templates can render
 * (`editor-structural-authoring`, decision 4). Removal is offered only for what
 * the candidate added; an entry they added is removed beside the entry itself.
 */
export function AddSection({
  structural,
  onStructuralChange,
  outOfOrder = [],
}: {
  structural: ResumeEdits;
  onStructuralChange: (next: ResumeEdits) => void;
  /** Experience entries that are not in reverse-chronological order. */
  outOfOrder?: readonly number[];
}) {
  /* Minted here, so an addition survives the writer producing a new resume. */
  const mint = () =>
    `add-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  const added = structural.filter(isSectionEdit);

  function addSection() {
    onStructuralChange([
      ...structural,
      {
        kind: 'section',
        ref: mint(),
        heading: m.rail_new_section(),
        author: 'candidate',
        entries: [
          { title: m.rail_new_title(), bullets: [m.rail_new_bullet()] },
        ],
      },
    ]);
  }

  /*
   * Dropped by removing the addition itself rather than recording a `drop`:
   * the entry was never anywhere but this overlay.
   */
  function remove(ref: string) {
    onStructuralChange(
      structural.filter(
        (edit) =>
          !((isAppendEdit(edit) || isSectionEdit(edit)) && edit.ref === ref),
      ),
    );
  }

  return (
    <div className="mx-auto mt-(--space-5) flex w-full max-w-[34rem] flex-col items-center gap-(--space-3) print:hidden">
      <button
        type="button"
        className="group flex w-full items-center justify-center gap-(--space-2) rounded-(--radius-lg) border border-dashed border-(--color-border-strong) bg-transparent px-(--space-4) py-(--space-3) text-(length:--text-sm) font-medium text-(--color-text-muted) cursor-pointer [transition:border-color_var(--dur-fast)_var(--ease-out),_background_var(--dur-fast)_var(--ease-out),_color_var(--dur-fast)_var(--ease-out)] hover:border-(--color-accent) hover:bg-(--color-selected) hover:text-(--color-accent-ink) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[2px] motion-reduce:[transition:none]"
        onClick={addSection}
      >
        <span className="grid size-5 place-items-center rounded-full bg-(--color-surface-2) [transition:transform_var(--dur-base)_var(--ease-out)] group-hover:rotate-90 group-hover:bg-(--color-surface) motion-reduce:[transition:none] motion-reduce:group-hover:rotate-0">
          <IconPlus size={14} aria-hidden />
        </span>
        {m.doc_add_section()}
      </button>

      {added.length > 0 && (
        <ul
          className="m-0 flex list-none flex-wrap justify-center gap-(--space-2) p-0"
          aria-label={m.doc_added_sections()}
        >
          {added.map((edit) => (
            <li
              key={edit.ref}
              className="flex items-center gap-(--space-1) rounded-full border border-(--color-border) bg-(--color-surface) py-[3px] pl-(--space-3) pr-[3px] text-(length:--text-xs) text-(--color-text-muted) shadow-(--shadow-sm) animate-check-pop motion-reduce:animate-none"
            >
              <span className="max-w-[14rem] truncate">{edit.heading}</span>
              <button
                type="button"
                className="grid size-5 place-items-center rounded-full border-0 bg-transparent text-(--color-text-subtle) cursor-pointer hover:bg-(--color-surface-2) hover:text-[var(--color-danger,_var(--color-warning))] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)"
                aria-label={m.rail_remove_label({ label: edit.heading })}
                onClick={() => remove(edit.ref)}
              >
                <IconX size={12} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {outOfOrder.length > 0 && (
        /* Stated, not refused: reverse-chronological order is what readers and
           tracking systems expect, and it is still the candidate's document. */
        <p
          className="m-0 text-center text-[length:0.75rem] leading-[1.45] text-(--color-text-subtle)"
          role="status"
        >
          {m.rail_out_of_order()}
        </p>
      )}
    </div>
  );
}
