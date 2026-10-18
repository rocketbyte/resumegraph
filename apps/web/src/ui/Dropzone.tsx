import {
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

export interface DropzoneProps {
  /** Called with the chosen file (drop or browse). */
  onFile: (file: File) => void;
  accept?: string;
  /** Accessible label for the control. */
  label: string;
  /** Content to render inside (e.g. hint text or the selected file name). */
  children?: ReactNode;
  /** Marks a file as selected (solid border). */
  hasFile?: boolean;
  error?: boolean;
  className?: string;
}

/** Accessible file picker: drag-and-drop, click, or keyboard (Enter/Space). */
export function Dropzone({
  onFile,
  accept,
  label,
  children,
  hasFile,
  error,
  className,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  function open() {
    inputRef.current?.click();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={label}
      className={cn(
        'ui-dropzone',
        over && 'ui-dropzone--over',
        hasFile && 'ui-dropzone--has-file',
        error && 'ui-dropzone--error',
        className,
      )}
      onClick={open}
      onKeyDown={onKeyDown}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="ui-dropzone__input"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
        }}
      />
      {children}
    </div>
  );
}
