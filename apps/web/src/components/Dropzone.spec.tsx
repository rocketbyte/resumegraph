import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dropzone } from './Dropzone';

describe('Dropzone', () => {
  it('reports the chosen file', async () => {
    const onFile = vi.fn();
    render(<Dropzone label="Upload resume" onFile={onFile} />);

    const zone = screen.getByRole('button', { name: 'Upload resume' });
    const input = zone.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['cv'], 'cv.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(onFile).toHaveBeenCalledWith(file));
  });
});
