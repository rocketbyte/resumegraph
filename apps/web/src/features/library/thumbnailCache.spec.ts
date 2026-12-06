import type { RunView } from '@resumegraph/core';
import { thumbnailRun } from './thumbnailCache.js';

const view = (run_id: string) => ({ run_id, status: 'done' }) as RunView;

describe('thumbnailCache', () => {
  it('reads a resume once per version, and again once it changed', async () => {
    const load = vi.fn(async (id: string) => view(id));

    await thumbnailRun('a', 't1', load);
    await thumbnailRun('a', 't1', load);
    expect(load).toHaveBeenCalledTimes(1);

    await thumbnailRun('a', 't2', load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does not remember a failed read', async () => {
    const load = vi
      .fn<(id: string) => Promise<RunView>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(view('b'));

    await expect(thumbnailRun('b', 't1', load)).rejects.toThrow('offline');
    await expect(thumbnailRun('b', 't1', load)).resolves.toEqual(view('b'));
  });

  it('reads at most three resumes at a time', async () => {
    let open = 0;
    let most = 0;
    const load = async (id: string) => {
      most = Math.max(most, ++open);
      await new Promise((r) => setTimeout(r, 5));
      open--;
      return view(id);
    };

    await Promise.all(
      ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((id) =>
        thumbnailRun(id, 't', load),
      ),
    );
    expect(most).toBe(3);
  });
});
