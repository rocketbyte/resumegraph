/** The build's settings, resolved in `vite.config.mts`. */
export interface ExtensionConfig {
  /** The API's quick function: reads and saves. */
  apiBase: string;
  /** The API's long-request function: background tailoring and PDFs. */
  apiWork: string;
  /** The web app, where the candidate connects and continues. */
  appUrl: string;
  /** The only origin a sign-in token is accepted from. */
  appOrigin: string;
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    appId?: string;
  };
  /** The Auth emulator in development; never set in a store build. */
  authEmulatorUrl: string | null;
}

declare global {
  const __CONFIG__: ExtensionConfig;
}
