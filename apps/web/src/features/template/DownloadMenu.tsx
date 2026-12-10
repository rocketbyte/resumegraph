import { Link } from 'react-router-dom';
import { cheapestPlanGranting } from '@resumegraph/core';
import { m } from '../../i18n/index.js';
import { useAccountPrompt } from '../billing/accountPrompt.js';
import { IconDownload } from '@tabler/icons-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export interface DownloadMenuProps {
  /**
   * Whether the account's plan includes the CLEAN export (`template_export`).
   * Without it a signed-in account still downloads the PDF, with the brand
   * watermark the server adds (#169), and is shown the plan that removes it.
   */
  canExport: boolean;
  /**
   * Produces the product's own PDF — a server render of this exact document,
   * not the browser's print dialog. May take a moment on a cold renderer, so it
   * is allowed to be async and the menu shows that it is working.
   */
  onExportPdf: () => void | Promise<void>;
  /** Whether an export is in flight, so the entry can say so. */
  exporting?: boolean;
  /** Downloads the presented resume as ATS-safe plain text. */
  onExportText: () => void;
  /**
   * A visible label on the trigger.
   *
   * Absent in the editor, where this sits in a row of icon controls and a text
   * button wrapped the bar onto a second line. The preview has one pair of
   * buttons and room for words, and an unlabelled icon in a header of two
   * actions is a guess the reader should not have to make.
   */
  label?: string;
  /** Extra classes on the trigger, so a host can style it as its own button. */
  triggerClassName?: string;
}

interface Format {
  id: string;
  label: () => string;
  hint: () => string;
  /** Absent means the product cannot produce this format yet. */
  run?: 'pdf' | 'text';
}

/**
 * The formats the editor offers.
 *
 * Data rather than markup, so #32's server-rendered PDF and #33's LaTeX arrive
 * as entries instead of a redesign.
 *
 * `.docx` is LISTED and disabled rather than omitted. A candidate whose employer
 * wants Word learns it here in a second; leaving it out means they search the
 * UI, then the docs, then support. Naming a gap is cheaper than having it
 * discovered.
 */
const FORMATS: Format[] = [
  {
    id: 'pdf',
    label: () => 'PDF',
    /*
     * The claim moved. This used to open the browser's print dialog and call
     * itself page-accurate, which was true only of whatever the reader's driver
     * decided. The file the product renders now is the document, so the hint can
     * say what the artifact is rather than how it is produced.
     */
    hint: m.dl_pdf_hint,
    run: 'pdf',
  },
  {
    id: 'txt',
    label: m.dl_txt,
    hint: m.dl_txt_hint,
    run: 'text',
  },
  {
    id: 'docx',
    label: m.dl_docx,
    hint: m.dl_docx_hint,
  },
];

/**
 * Export, as a menu at the end of the action bar.
 *
 * Every signed-in account downloads its PDF. Without the export entitlement the
 * file carries the brand watermark — decided by the server, which is the only
 * place it can be — so the menu names it as such and shows the plan that
 * removes it. Plain text cannot carry a mark, so it stays behind the plan.
 */
export function DownloadMenu({
  canExport,
  exporting = false,
  onExportPdf,
  onExportText,
  label,
  triggerClassName,
}: DownloadMenuProps) {
  /* Which sellable plan unlocks export — asked of the catalog, never assumed. */
  const unlock = cheapestPlanGranting('template_export');
  const requestAccount = useAccountPrompt();

  const choose = (format: Format) => {
    if (format.run === 'pdf') void onExportPdf();
    else if (format.run === 'text') onExportText();
  };

  return (
    <DropdownMenu>
      {/*
       * Icon-only by default, like Save beside it: the editor's bar is a row of
       * controls, and two text buttons at the end of it wrapped onto a second
       * line. There the word survives as the accessible name and the tooltip,
       * and the menu names every format the moment it opens. A host with room
       * for words passes `label`, and then the visible word IS the accessible
       * name — an `aria-label` over it would be a second, competing one.
       */}
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className={
              triggerClassName
                ? triggerClassName
                : 'inline-flex items-center justify-center gap-[3px] h-[1.875rem] text-(--color-text-muted) bg-(--color-surface) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] cursor-pointer shadow-(--shadow-sm) [transition:background_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out),_transform_var(--dur-fast)_var(--ease-out)] w-[2.375rem] p-0 hover:not-disabled:text-(--color-text) hover:not-disabled:bg-(--color-surface-2) hover:not-disabled:shadow-(--shadow-md) hover:not-disabled:[transform:translateY(-1px)] active:not-disabled:shadow-none active:not-disabled:[transform:translateY(0)] disabled:shadow-none disabled:text-(--color-text-subtle) disabled:cursor-default disabled:opacity-[0.55] motion-reduce:[transition:none] motion-reduce:hover:not-disabled:[transform:none] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] data-pending:text-(--color-on-accent) data-pending:bg-(--color-accent) data-pending:border-(--color-accent) data-[tone=error]:text-(--color-on-danger) data-[tone=error]:bg-(--color-danger-fill) data-[tone=error]:border-(--color-danger-fill)'
            }
            aria-label={label ? undefined : m.dl_download()}
            title={label ?? m.dl_download()}
          />
        }
      >
        <IconDownload size={16} />
        {label}
        <span
          className="w-0 h-0 border-t-[length:4px] border-t-[currentColor] border-r-[length:4px] border-r-[transparent] border-l-[length:4px] border-l-[transparent]"
          data-slot="caret"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        aria-label={m.dl_format()}
        className="w-64"
      >
        {canExport ? (
          FORMATS.map((format) => (
            <DropdownMenuItem
              key={format.id}
              disabled={!format.run || (exporting && format.id === 'pdf')}
              onClick={() => choose(format)}
              className="flex-col items-start gap-0.5"
            >
              <span className="font-medium">{format.label()}</span>
              <span className="text-xs text-muted-foreground">
                {exporting && format.id === 'pdf'
                  ? m.dl_building()
                  : format.hint()}
              </span>
            </DropdownMenuItem>
          ))
        ) : (
          /*
           * The unlock is NAMED FROM THE CATALOG, never written here. This read
           * "included from Starter" and linked to `?plan=starter` long after
           * Starter was retired from sale — so the one moment a buyer's
           * attention is undivided, having just made the thing they came for,
           * pointed at a plan nobody could buy and a selection that parsed to
           * nothing.
           */
          <DropdownMenuGroup>
            {requestAccount ? (
              /* Without an account, the account is what unlocks it. */
              <>
                <DropdownMenuLabel className="font-normal whitespace-normal">
                  {m.dl_account_required()}
                </DropdownMenuLabel>
                <DropdownMenuItem onClick={requestAccount}>
                  {m.gate_create_account()}
                </DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuItem
                  disabled={exporting}
                  onClick={() => void onExportPdf()}
                  className="flex-col items-start gap-0.5"
                >
                  <span className="font-medium">{m.dl_pdf_watermarked()}</span>
                  <span className="text-xs text-muted-foreground">
                    {exporting ? m.dl_building() : m.dl_pdf_watermarked_hint()}
                  </span>
                </DropdownMenuItem>
                {/* Nothing sellable removes it — then nothing is offered. */}
                {unlock && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="font-normal whitespace-normal">
                      {m.dl_clean_from({ plan: unlock.details.name })}
                    </DropdownMenuLabel>
                    <DropdownMenuItem
                      render={<Link to={`/upgrade?plan=${unlock.id}`} />}
                    >
                      {m.dl_see_plan({ plan: unlock.details.name })}
                    </DropdownMenuItem>
                  </>
                )}
              </>
            )}
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
