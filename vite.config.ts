import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Manual registration in src/main.tsx so SW stays disabled inside Capacitor.
      injectRegister: null,
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'BSR Resource Planner',
        short_name: 'BSR Planner',
        description:
          'Plan character, weapon, skill, and stamp materials for Bleach: Soul Resonance.',
        theme_color: '#09090B',
        background_color: '#09090B',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // Keep large Shippori Mincho CJK subsets out of initial PWA precache;
        // Capacitor still bundles all emitted dist/assets locally.
        globIgnores: ['**/shippori-mincho-*.woff*', '**/*.woff'],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/shippori-mincho-.*\.(?:woff2|woff)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'shippori-mincho-cjk',
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 90,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
})
