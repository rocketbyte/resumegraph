import { type App, getApps, initializeApp } from 'firebase-admin/app';
import { type Firestore, getFirestore } from 'firebase-admin/firestore';
import { type Auth, getAuth } from 'firebase-admin/auth';
import { getStorage } from 'firebase-admin/storage';
import { getAppCheck, type AppCheck } from 'firebase-admin/app-check';

/**
 * The bucket type `firebase-admin` actually returns, rather than one from a
 * second copy of `@google-cloud/storage`: firebase-admin 14.5 moved to storage
 * v8, and a v7 `Bucket` imported directly no longer matched it.
 */
type Bucket = ReturnType<ReturnType<typeof getStorage>['bucket']>;

/**
 * Firebase Admin SDK initialization for `apps/api`. Initialized exactly once and
 * exposed through injectable accessors — the seam every later server adapter
 * (RunStore, ResumeFileStore, auth verification) builds on.
 *
 * The Admin SDK auto-detects the emulator hosts (`FIRESTORE_EMULATOR_HOST`,
 * `FIREBASE_AUTH_EMULATOR_HOST`, `STORAGE_EMULATOR_HOST`), so this same code path
 * targets the local emulator suite in dev and the runtime service account in prod
 * with no branching. No `firebase-admin` type escapes this module's consumers in
 * `apps/api`; `libs/core`/`libs/agents` never import it.
 */
let app: App | undefined;

export function getFirebaseApp(): App {
  if (app) return app;
  // Reuse an already-initialized default app (e.g. under the Functions runtime).
  app = getApps()[0] ?? initializeApp();
  return app;
}

export function getDb(): Firestore {
  return getFirestore(getFirebaseApp());
}

export function getAuthAdmin(): Auth {
  return getAuth(getFirebaseApp());
}

export function getBucket(name = process.env['CVGS_RESUME_BUCKET']): Bucket {
  return getStorage(getFirebaseApp()).bucket(name);
}

export function getAppCheckAdmin(): AppCheck {
  return getAppCheck(getFirebaseApp());
}
