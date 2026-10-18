import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cheapestPlanGranting } from '@cvgs/core';
import { useDismiss } from '../../ui/index.js';
import './controls.css';
import { m } from '../../i18n/index.js';
import { useAccountPrompt } from '../billing/accountPrompt.js';
import { IconDownload } from '@tabler/icons-react';

export interface DownloadMenuProps {
  /** Whether the account's plan includes exporting a designed resume. */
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
 * Gated by the export entitlement — and only the export: choosing a template and
 * editing are free on every plan, so an unentitled account is told what unlocks
 * this and given the way there rather than shown a control that does nothing.
 */
export function DownloadMenu({
  canExport,
  exporting = false,
  onExportPdf,
  onExportText,
  label,
  triggerClassName,
}: DownloadMenuProps) {
  const [open, setOpen] = useState(false);
  /* Which sellable plan unlocks export — asked of the catalog, never assumed. */
  const unlock = cheapestPlanGranting('template_export');
  const requestAccount = useAccountPrompt();
  const root = useRef<HTMLDivElement>(null);

  /* Was inline here; shared with the library card's menu since #68. */
  useDismiss(
    open,
    root,
    useCallback(() => setOpen(false), []),
  );

  const choose = (format: Format) => {
    if (!format.run) return;
    setOpen(false);
    if (format.run === 'pdf') onExportPdf();
    else onExportText();
  };

  return (
    <div className="dl" ref={root}>
      {/*
       * Icon-only by default, like Save beside it: the editor's bar is a row of
       * controls, and two text buttons at the end of it wrapped onto a second
       * line. There the word survives as the accessible name and the tooltip,
       * and the menu names every format the moment it opens. A host with room
       * for words passes `label`, and then the visible word IS the accessible
       * name — an `aria-label` over it would be a second, competing one.
       */}
      <button
        type="button"
        className={
          triggerClassName
            ? `dl__trigger ${triggerClassName}`
            : 'fmt__action dl__trigger'
        }
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label ? undefined : m.dl_download()}
        title={label ?? m.dl_download()}
        onClick={() => setOpen((o) => !o)}
      >
        <IconDownload size={16} />
        {label}
        <span className="dl__caret" aria-hidden="true" />
      </button>

      {open && (
        <div className="dl__menu" role="menu" aria-label={m.dl_format()}>
          {canExport ? (
            FORMATS.map((format) => (
              <button
                key={format.id}
                type="button"
                role="menuitem"
                className="dl__item"
                disabled={!format.run || (exporting && format.id === 'pdf')}
                onClick={() => choose(format)}
              >
                <span className="dl__label">{format.label()}</span>
                <span className="dl__hint">
                  {exporting && format.id === 'pdf'
                    ? m.dl_building()
                    : format.hint()}
                </span>
              </button>
            ))
          ) : (
            <div className="dl__locked">
              {/*
               * The unlock is NAMED FROM THE CATALOG, never written here. This
               * read "included from Starter" and linked to `?plan=starter` long
               * after Starter was retired from sale — so the one moment a
               * buyer's attention is undivided, having just made the thing they
               * came for, pointed at a plan nobody could buy and a selection
               * that parsed to nothing.
               */}
              {requestAccount ? (
                /* Without an account, the account is what unlocks it. */
                <>
                  <p>{m.dl_account_required()}</p>
                  <button
                    type="button"
                    className="dl__account"
                    onClick={() => {
                      setOpen(false);
                      requestAccount();
                    }}
                  >
                    {m.gate_create_account()}
                  </button>
                </>
              ) : unlock ? (
                <>
                  <p>{m.dl_included_from({ plan: unlock.details.name })}</p>
                  <Link
                    to={`/upgrade?plan=${unlock.id}`}
                    onClick={() => setOpen(false)}
                  >
                    {m.dl_see_plan({ plan: unlock.details.name })}
                  </Link>
                </>
              ) : (
                /* Nothing sellable grants it — a state, not a sale. */
                <p>{m.dl_unavailable()}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
