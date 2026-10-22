/*
 * A form in a side panel (#138): the panel floats a step in from the screen's
 * edge as a rounded card, opens with a title and one line saying what the form
 * is for, scrolls its fields, and keeps its actions in a footer under a rule.
 * On a phone it rises from the bottom instead. Every form sheet composes these
 * with `SheetContent`, `SheetHeader`, its `<form>` and `SheetFooter`, so the
 * panels read as one family.
 */

/** `SheetContent`: the floating card on the right, a bottom sheet on a phone. */
export const FORM_SHEET =
  'gap-0 p-0 shadow-xl ring-1 ring-foreground/8 data-[side=bottom]:max-h-[92dvh] data-[side=bottom]:rounded-t-lg data-[side=right]:inset-y-3 data-[side=right]:right-3 data-[side=right]:h-auto data-[side=right]:w-[calc(100%-1.5rem)] data-[side=right]:rounded-lg data-[side=right]:border-0 data-[side=right]:sm:max-w-[30rem] [&>[data-slot=sheet-close]]:top-5 [&>[data-slot=sheet-close]]:right-5';

/** `SheetHeader`: no rule under it — the title leads straight into the fields. */
export const FORM_SHEET_HEADER = 'gap-1 px-6 pt-6 pb-5 pr-14';

/** `SheetTitle`. */
export const FORM_SHEET_TITLE =
  'font-heading text-lg leading-[1.45] font-semibold';

/** The `<form>`: the part that scrolls, labels a step smaller than the fields. */
export const FORM_SHEET_BODY =
  'flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 pt-1 pb-6 [&_[data-slot=field-label]]:text-[0.8125rem] [&_legend]:text-[0.8125rem]';

/** `SheetFooter`: Cancel, then the form's one action. */
export const FORM_SHEET_FOOTER =
  'flex-row justify-end gap-2 border-t px-6 py-4';

/** "(optional)" after a label, quieter than the label. */
export const FORM_OPTIONAL = 'font-normal text-(--color-text-muted)';
