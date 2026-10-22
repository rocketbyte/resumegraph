import type { ReactNode } from 'react';
import { useDropzone } from 'react-dropzone';
import { cn } from '@/lib/utils';

export interface DropzoneProps {
  onFile: (file: File) => void;
  /** Passed to the file picker; drops are not filtered, as before. */
  accept?: string;
  /** The zone's accessible name. */
  label: string;
  children?: ReactNode;
  hasFile?: boolean;
  error?: boolean;
  className?: string;
}

/** A file target that also opens the picker — by click, Enter or Space. */
export function Dropzone({
  onFile,
  accept,
  label,
  children,
  hasFile,
  error,
  className,
}: DropzoneProps) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    multiple: false,
    onDrop: ([file]) => {
      if (file) onFile(file);
    },
  });

  return (
    <div
      {...getRootProps({
        role: 'button',
        'aria-label': label,
        className: cn(
          'flex cursor-pointer flex-col items-center justify-center gap-(--space-2) rounded-lg border-[1.5px] border-dashed border-(--color-border-strong) bg-(--color-surface-2) p-(--space-6) text-center text-(--color-text-muted) transition-[border-color,background] duration-(--dur-fast) ease-(--ease-out) hover:border-(--color-accent)',
          'data-has-file:border-solid data-has-file:border-(--color-accent) data-has-file:text-(--color-text)',
          'data-error:border-(--color-danger) data-error:text-(--color-danger)',
          'data-drag-over:border-(--color-accent) data-drag-over:bg-(--color-accent-weak) data-drag-over:text-(--color-accent)',
          className,
        ),
      })}
      data-drag-over={isDragActive || undefined}
      data-has-file={hasFile || undefined}
      data-error={error || undefined}
    >
      <input {...getInputProps({ accept })} />
      {children}
    </div>
  );
}
