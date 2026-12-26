/**
 * What the provider charges, in US dollars per million tokens.
 *
 * The benchmark's only prices, with the day they were read. A before and an
 * after are only comparable at the same prices, so results record these too.
 */
export const PRICES_READ_ON = '2026-12-25';

interface ModelPrice {
  input: number;
  output: number;
  cacheRead: number;
  /** The shortest prompt the provider will cache, in tokens. */
  smallestCached: number;
}

export const PRICES: Record<string, ModelPrice> = {
  'claude-haiku-4-5': {
    input: 1,
    output: 5,
    cacheRead: 0.1,
    smallestCached: 4096,
  },
  // For prompts up to 100,000 tokens, which every step is far below.
  'claude-haiku-5-5': {
    input: 0.1,
    output: 0.5,
    cacheRead: 0.01,
    smallestCached: 512,
  },
  'claude-sonnet-5': {
    input: 2,
    output: 10,
    cacheRead: 0.2,
    smallestCached: 1024,
  },
  'claude-sonnet-5-6': {
    input: 2,
    output: 10,
    cacheRead: 0.1,
    smallestCached: 512,
  },
  'claude-opus-5-6': {
    input: 4,
    output: 20,
    cacheRead: 0.2,
    smallestCached: 512,
  },
};

/** A five-minute cache write, against the input price. */
const CACHE_WRITE = 1.25;
const MILLION = 1_000_000;

export function priceOf(model: string): ModelPrice {
  const price = PRICES[model];
  if (!price) {
    throw new Error(`no price for ${model}: add it to benchmark/prices.ts`);
  }
  return price;
}

export interface BilledTokens {
  input: number;
  cache_read: number;
  cache_write: number;
  output: number;
}

/** What the provider charged for one response. */
export function billedCost(model: string, tokens: BilledTokens): number {
  const price = priceOf(model);
  return (
    (tokens.input * price.input +
      tokens.cache_read * price.cacheRead +
      tokens.cache_write * price.input * CACHE_WRITE +
      tokens.output * price.output) /
    MILLION
  );
}

/**
 * What the same response costs from a given state of the cache, so a comparison
 * does not depend on what happened to be cached that minute.
 *
 * `marked` is the length of the prefix the request asks to have cached. `cached`
 * is how much of it an earlier request already wrote: nothing when cold, the
 * system prompt and schema when warm. What is marked and not cached is a cache
 * write; what follows the mark is ordinary input.
 */
export function modelledCost(
  model: string,
  tokens: { prompt: number; marked: number; cached: number; output: number },
): number {
  const price = priceOf(model);
  const cacheable = (length: number) =>
    length >= price.smallestCached ? length : 0;
  const read = cacheable(tokens.cached);
  const written = Math.max(0, cacheable(tokens.marked) - read);
  return (
    (read * price.cacheRead +
      written * price.input * CACHE_WRITE +
      (tokens.prompt - read - written) * price.input +
      tokens.output * price.output) /
    MILLION
  );
}

/** The most one call can cost: every byte pair a token, and the output limit reached. */
export function worstCost(
  model: string,
  prompt: string,
  maxTokens: number,
): number {
  const price = priceOf(model);
  const promptTokens = Buffer.byteLength(prompt) / 2;
  return (
    (promptTokens * price.input * CACHE_WRITE + maxTokens * price.output) /
    MILLION
  );
}
