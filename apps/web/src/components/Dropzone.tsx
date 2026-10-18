import type { ReactNode } from 'react';
import { useDropzone } from 'react-dropzone';
import { cn } from '@/lib/utils';
import './dropzone.css';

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
          'ui-dropzone',
          isDragActive && 'ui-dropzone--over',
          hasFile && 'ui-dropzone--has-file',
          error && 'ui-dropzone--error',
          className,
        ),
      })}
    >
      <input {...getInputProps({ accept })} />
      {children}
    </div>
  );
}
