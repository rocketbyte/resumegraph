import { z } from 'zod';

/**
 * `POST /auth/extension-token` (#141): a Firebase custom token for the caller,
 * which the browser extension signs in with. Single use in practice — the
 * extension exchanges it for its own session at once — and never stored.
 */
export const ExtensionTokenResponseSchema = z.object({
  token: z.string().min(1),
});
export type ExtensionTokenResponse = z.infer<
  typeof ExtensionTokenResponseSchema
>;

/**
 * The one message the web app sends the extension: the token above. Typed so
 * both ends agree on its shape, and checked on receipt like any other input.
 */
export const ExtensionConnectMessageSchema = z.object({
  type: z.literal('resumegraph:connect'),
  token: z.string().min(1),
});
export type ExtensionConnectMessage = z.infer<
  typeof ExtensionConnectMessageSchema
>;

/** The extension's Chrome Web Store page (#171): where the app links to it. */
export const CHROME_EXTENSION_URL =
  'https://chromewebstore.google.com/detail/gdllmkikpghjofggejfbomdlpicljkoi';
