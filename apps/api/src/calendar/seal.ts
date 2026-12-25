import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from 'node:crypto';
import { MisconfiguredError } from '@resumegraph/core';

/**
 * Encrypts what Google grants, so the database alone gives no access
 * (`google-calendar-sync`, #177). AES-256-GCM with a random nonce; the account
 * id is authenticated with it, so a sealed value copied to another account does
 * not open.
 */
export interface Sealer {
  seal(value: string, uid: string): string;
  open(sealed: string, uid: string): string;
  /** Sealed with a key that is being replaced: seal it again when convenient. */
  isOld(sealed: string): boolean;
}

/**
 * `CALENDAR_TOKEN_KEY`: `version:base64key`, comma-separated. The first seals;
 * the others only open, so a key is replaced by putting a new one first.
 */
export function createSealer(setting: string): Sealer {
  const keys = setting.split(',').map((entry) => {
    const [version, encoded] = entry.trim().split(':');
    const key = Buffer.from(encoded ?? '', 'base64');
    if (!version || key.length !== 32) {
      throw new MisconfiguredError(
        'CALENDAR_TOKEN_KEY must be version:base64 of 32 bytes',
      );
    }
    return { version, key };
  });
  const [current] = keys as [(typeof keys)[number]];

  return {
    seal(value, uid) {
      const nonce = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', current.key, nonce);
      cipher.setAAD(Buffer.from(uid));
      const body = Buffer.concat([
        cipher.update(value, 'utf8'),
        cipher.final(),
      ]);
      return [
        current.version,
        nonce.toString('base64url'),
        cipher.getAuthTag().toString('base64url'),
        body.toString('base64url'),
      ].join('.');
    },
    open(sealed, uid) {
      const [version, nonce, tag, body] = sealed.split('.') as [
        string,
        string,
        string,
        string,
      ];
      const found = keys.find((k) => k.version === version);
      if (!found) {
        throw new MisconfiguredError(
          'CALENDAR_TOKEN_KEY no longer holds the key a credential was sealed with',
        );
      }
      const decipher = createDecipheriv(
        'aes-256-gcm',
        found.key,
        Buffer.from(nonce, 'base64url'),
        { authTagLength: 16 },
      );
      decipher.setAAD(Buffer.from(uid));
      decipher.setAuthTag(Buffer.from(tag, 'base64url'));
      return Buffer.concat([
        decipher.update(Buffer.from(body, 'base64url')),
        decipher.final(),
      ]).toString('utf8');
    },
    isOld: (sealed) => !sealed.startsWith(`${current.version}.`),
  };
}

export const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

/** One id per owner and event: a suggestion's, and a waiting change's. */
export const eventKey = (uid: string, eventId: string) =>
  sha256(`${uid}\n${eventId}`).slice(0, 40);

/** A dismissed event or series, unreadable without the connection's salt. */
export const markerOf = (
  salt: string,
  kind: 'event' | 'series',
  googleId: string,
) =>
  createHmac('sha256', salt)
    .update(`${kind}:${googleId}`)
    .digest('hex')
    .slice(0, 32);
