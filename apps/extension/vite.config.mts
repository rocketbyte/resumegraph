/// <reference types='vitest/config' />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { ExtensionConfig } from './src/env.js';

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
 * Every setting the extension is built with, resolved and validated once from
 * the root `.env` (or the file `tools/package.mjs` builds from). The code reads
 * it as `__CONFIG__`, and the manifest is generated from the same values, so
 * the hosts it may call are exactly the hosts the code calls.
 */
function resolveConfig(env: Record<string, string>): ExtensionConfig {
  const apiBase = originOf(
    env['VITE_API_BASE_URL'] || 'http://localhost:3000',
    'VITE_API_BASE_URL',
  );
  const appUrl = (
    env['VITE_EXTENSION_APP_URL'] || 'http://localhost:4200'
  ).replace(/\/+$/, '');
  return {
    apiBase,
    apiWork: env['VITE_API_WORK_URL']
      ? originOf(env['VITE_API_WORK_URL'], 'VITE_API_WORK_URL')
      : apiBase,
    appUrl,
    appOrigin: originOf(appUrl, 'VITE_EXTENSION_APP_URL'),
    firebase: {
      apiKey: env['VITE_FIREBASE_API_KEY'] || 'demo-api-key',
      authDomain:
        env['VITE_FIREBASE_AUTH_DOMAIN'] || 'demo-cvgs.firebaseapp.com',
      projectId: env['VITE_FIREBASE_PROJECT_ID'] || 'demo-cvgs',
      ...(env['VITE_FIREBASE_APP_ID'] && {
        appId: env['VITE_FIREBASE_APP_ID'],
      }),
    },
    authEmulatorUrl: env['VITE_FIREBASE_AUTH_EMULATOR_URL'] || null,
  };
}

/**
 * Manifest V3, least privilege: `activeTab` + `scripting` read the one tab the
 * candidate acts on, `storage` keeps session state, `contextMenus` adds the
 * right-click entry, and the only hosts it may reach are the API's. Only the
 * app may hand it a sign-in token (`externally_connectable`).
 */
function manifest(config: ExtensionConfig): Plugin {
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
            /* A keyboard press is a user gesture: it grants `activeTab`. */
            commands: {
              _execute_action: {
                suggested_key: { default: 'Alt+Shift+R' },
              },
            },
            permissions: ['activeTab', 'contextMenus', 'scripting', 'storage'],
            host_permissions: [
              ...new Set([`${config.apiBase}/*`, `${config.apiWork}/*`]),
            ],
            background: { service_worker: 'background.js', type: 'module' },
            externally_connectable: { matches: [`${config.appOrigin}/*`] },
            content_security_policy: {
              extension_pages:
                "script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'",
            },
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
  const config = resolveConfig(env);
  return {
    root: import.meta.dirname,
    cacheDir: '../../node_modules/.vite/apps/extension',
    envDir: '../../',
    plugins: [react(), manifest(config)],
    define: { __CONFIG__: JSON.stringify(config) },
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
