import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves this project at https://<user>.github.io/roots/
  base: '/roots/',
  plugins: [
    react(),
    tailwindcss(),
    // Makes the site installable, and keeps its files on the device so it
    // opens with no connection. Calls to the account service are not kept.
    VitePWA({
      // A new version waits until the app is closed and opened again, so a
      // page being edited is never reloaded from under someone.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['logo.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/roots/',
        name: 'ROOTS',
        short_name: 'Roots',
        description:
          'Roots turns your questions, ideas and goals into a living tree.',
        // The canvas color, so the window is not white while the app starts.
        background_color: '#070b1e',
        theme_color: '#070b1e',
        display: 'standalone',
        icons: [
          { src: 'icons/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/pwa-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/pwa-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Opening a page from anywhere in the app gives the app, which
        // reads the address itself. The server has no such pages.
        navigateFallback: '/roots/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // Generous headroom for cold starts on slow or busy CI runners.
    testTimeout: 15_000,
  },
})
