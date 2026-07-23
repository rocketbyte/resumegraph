/**
 * Minimal single-consumer async queue: `push` values as they arrive, `close`
 * when done, and consume via `for await`. Used to bridge the writer's streaming
 * `onDelta` callback into the `write` segment's async iterable.
 */
export interface AsyncQueue<T> {
  push(value: T): void;
  close(): void;
  [Symbol.asyncIterator](): AsyncGenerator<T, void, void>;
}

export function createAsyncQueue<T>(): AsyncQueue<T> {
  const values: T[] = [];
  let closed = false;
  let wake: (() => void) | null = null;

  const signal = () => {
    wake?.();
    wake = null;
  };

  return {
    push(value: T) {
      values.push(value);
      signal();
    },
    close() {
      closed = true;
      signal();
    },
    async *[Symbol.asyncIterator]() {
      for (;;) {
        if (values.length > 0) {
          yield values.shift() as T;
          continue;
        }
        if (closed) return;
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
      }
    },
  };
}
