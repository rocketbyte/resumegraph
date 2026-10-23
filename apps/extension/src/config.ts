/**
 * Where the extension's two peers live, from the build's environment (the
 * workspace-root `.env`, as the web app reads it). The manifest is generated
 * from the same values, so its permissions always match what is called.
 */
export const API_BASE: string =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
export const APP_URL: string =
  import.meta.env.VITE_EXTENSION_APP_URL || 'http://localhost:4200';
export const APP_ORIGIN: string = __APP_ORIGIN__;

export const FIREBASE = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'demo-api-key',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'demo-cvgs.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-cvgs',
  ...(import.meta.env.VITE_FIREBASE_APP_ID && {
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  }),
};
export const AUTH_EMULATOR_URL: string | undefined =
  import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL || undefined;
