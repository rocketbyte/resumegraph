import { parseFrame, parseSse } from './sse.js';

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const c of chunks) controller.enqueue(enc.encode(c));
      controller.close();
    },
  });
}

describe('SSE parsing', () => {
  it('parses an event/data frame', () => {
    expect(parseFrame('event: delta\ndata: hello')).toEqual({
      event: 'delta',
      data: 'hello',
    });
  });

  it('ignores a frame with no data', () => {
    expect(parseFrame('event: ping')).toBeNull();
  });

  it('streams delta frames then a result frame', async () => {
    const stream = streamOf([
      'event: delta\ndata: draft ',
      '\n\nevent: delta\ndata: more\n\n',
      'event: result\ndata: {"ok":true}\n\n',
    ]);
    const frames = [];
    for await (const f of parseSse(stream)) frames.push(f);
    expect(frames.map((f) => f.event)).toEqual(['delta', 'delta', 'result']);
    expect(frames[2].data).toBe('{"ok":true}');
  });
});
