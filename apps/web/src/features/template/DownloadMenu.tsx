import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../ui/index.js';
import './controls.css';

export interface DownloadMenuProps {
  /** Whether the account's plan includes exporting a designed resume. */
  canExport: boolean;
  /** Writes the document to paper (or the browser's Save-as-PDF). */
  onExportPdf: () => void;
  /** Downloads the presented resume as ATS-safe plain text. */
  onExportText: () => void;
}

interface Format {
  id: string;
  label: string;
  hint: string;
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
    label: 'PDF',
    hint: 'Print-ready, US Letter',
    run: 'pdf',
  },
  {
    id: 'txt',
    label: 'Plain text (.txt)',
    hint: 'Safe to paste into any ATS',
    run: 'text',
  },
  {
    id: 'docx',
    label: 'Word (.docx)',
    hint: 'Not available yet',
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
  onExportPdf,
  onExportText,
}: DownloadMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Close on an outside click or Escape — the two ways anyone dismisses a menu.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (format: Format) => {
    if (!format.run) return;
    setOpen(false);
    if (format.run === 'pdf') onExportPdf();
    else onExportText();
  };

  return (
    <div className="dl" ref={root}>
      {/*
       * Icon-only, like Save beside it: the bar is a row of controls, and two
       * text buttons at the end of it wrapped onto a second line. The label
       * survives as the accessible name and the tooltip, and the menu itself
       * names every format the moment it opens.
       */}
      <button
        type="button"
        className="fmt__action dl__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Download"
        title="Download"
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="download" size={16} />
        <span className="dl__caret" aria-hidden="true" />
      </button>

      {open && (
        <div className="dl__menu" role="menu" aria-label="Download format">
          {canExport ? (
            FORMATS.map((format) => (
              <button
                key={format.id}
                type="button"
                role="menuitem"
                className="dl__item"
                disabled={!format.run}
                onClick={() => choose(format)}
              >
                <span className="dl__label">{format.label}</span>
                <span className="dl__hint">{format.hint}</span>
              </button>
            ))
          ) : (
            <div className="dl__locked">
              <p>Exporting your résumé is included from Starter.</p>
              <Link to="/plans?plan=starter" onClick={() => setOpen(false)}>
                See plans →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
