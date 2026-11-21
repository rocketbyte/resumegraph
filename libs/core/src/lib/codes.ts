/*
 * Crockford's base32: digits and capitals without I, L, O and U, so a code read
 * aloud or copied by hand cannot be mistyped into another one. Shared by
 * referral codes and coupons, which differ only in length.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * A code of `length` symbols from random `bytes`. Each byte picks a symbol by
 * its low five bits; 256 is a multiple of 32, so every symbol is equally likely.
 */
export function generateCode(bytes: Uint8Array, length: number): string {
  if (bytes.length < length)
    throw new Error('not enough randomness for a code');
  let code = '';
  for (let i = 0; i < length; i++) code += ALPHABET[bytes[i] & 31];
  return code;
}

/**
 * A typed or linked code in its stored form, or null unless it has exactly
 * `length` symbols. Case, spaces and dashes do not matter, and the letters
 * people confuse with digits are read as those digits.
 */
export function normalizeCode(input: string, length: number): string | null {
  const code = input
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/[IL]/g, '1')
    .replace(/O/g, '0');
  if (code.length !== length) return null;
  for (const symbol of code) if (!ALPHABET.includes(symbol)) return null;
  return code;
}

/** In groups of four, for reading: `K7QM4XRD` → `K7QM-4XRD`. */
export function formatCode(code: string): string {
  return code.match(/.{1,4}/g)?.join('-') ?? code;
}
