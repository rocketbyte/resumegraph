/// <reference types='vitest/config' />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * The browser extension (#141): a popup and a service worker, plus the
 * manifest, which is generated here so the two origins it trusts come from the
 * same environment as the build that talks to them.
 */

const pkg = JSON.parse(
  readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf8'),
) as { version: string };

const originOf = (url: string, name: string) => {
  try {
    return new URL(url).origin;
  } catch {
    throw new Error(`${name} must be an absolute URL, got "${url}"`);
  }
};

/**
 * Manifest V3, least privilege: `activeTab` + `scripting` read the one tab the
 * candidate clicked on, `storage` holds the hand-off token for a moment, and
 * the only host it may reach is the API. `externally_connectable` lets the app
 * — and only the app — hand it a sign-in token.
 */
function manifest(env: Record<string, string>): Plugin {
  const api = originOf(
    env['VITE_API_BASE_URL'] || 'http://localhost:3000',
    'VITE_API_BASE_URL',
  );
  const app = originOf(
    env['VITE_EXTENSION_APP_URL'] || 'http://localhost:4200',
    'VITE_EXTENSION_APP_URL',
  );
  const icons = {
    16: 'icons/16.png',
    32: 'icons/32.png',
    48: 'icons/48.png',
    128: 'icons/128.png',
  };
  return {
    name: 'resumegraph-extension-manifest',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.json',
        source: JSON.stringify(
          {
            manifest_version: 3,
            name: '__MSG_extName__',
            short_name: 'Resume Graph',
            description: '__MSG_extDescription__',
            default_locale: 'en',
            version: pkg.version,
            minimum_chrome_version: '116',
            icons,
            action: {
              default_popup: 'popup.html',
              default_title: '__MSG_actionTitle__',
              default_icon: { 16: icons[16], 32: icons[32] },
            },
            /*
             * Opens the popup from the keyboard (#171). Pressing it is a user
             * gesture on the tab, so it grants `activeTab` like a click does.
             */
            commands: {
              _execute_action: {
                suggested_key: { default: 'Alt+Shift+R' },
              },
            },
            permissions: ['activeTab', 'contextMenus', 'scripting', 'storage'],
            host_permissions: [`${api}/*`],
            background: { service_worker: 'background.js', type: 'module' },
            externally_connectable: { matches: [`${app}/*`] },
          },
          null,
          2,
        ),
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, resolve(import.meta.dirname, '../..'), 'VITE_');
  return {
    root: import.meta.dirname,
    cacheDir: '../../node_modules/.vite/apps/extension',
    envDir: '../../',
    plugins: [react(), manifest(env)],
    define: {
      /* The origin the service worker accepts a sign-in token from. */
      __APP_ORIGIN__: JSON.stringify(
        originOf(
          env['VITE_EXTENSION_APP_URL'] || 'http://localhost:4200',
          'VITE_EXTENSION_APP_URL',
        ),
      ),
    },
    build: {
      outDir: './dist',
      emptyOutDir: true,
      /* Extension pages forbid inline script; the preload polyfill is not needed. */
      modulePreload: { polyfill: false },
      rollupOptions: {
        input: {
          popup: resolve(import.meta.dirname, 'popup.html'),
          background: resolve(import.meta.dirname, 'src/background.ts'),
        },
        output: {
          /* The manifest names the worker, so its file name is fixed. */
          entryFileNames: (chunk) =>
            chunk.name === 'background'
              ? 'background.js'
              : 'assets/[name]-[hash].js',
        },
      },
    },
    test: {
      name: 'extension',
      watch: false,
      globals: true,
      environment: 'jsdom',
      include: ['src/**/*.spec.{ts,tsx}'],
      setupFiles: ['./src/test-setup.ts'],
      reporters: ['default'],
    },
  };
});
