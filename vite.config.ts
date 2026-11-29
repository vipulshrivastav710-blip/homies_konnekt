import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'assets/logo.jpg', 'assets/ui_reference.jpg'],
      manifest: {
        name: 'Homies Connect',
        short_name: 'HomiesConnect',
        description: 'Stay Connected With Your Loved Ones - Private Social Network',
        theme_color: '#2B1408',
        background_color: '#190A04',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: '/assets/logo.jpg',
            sizes: '192x192',
            type: 'image/jpeg',
            purpose: 'any maskable'
          },
          {
            src: '/assets/logo.jpg',
            sizes: '512x512',
            type: 'image/jpeg',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,woff2}'],
        // Security rule: Never cache private messages, auth tokens, or Supabase backend API calls
        navigateFallbackDenylist: [/^\/rest\/v1/, /^\/auth\/v1/, /^\/realtime/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Explicitly force NetworkOnly for any Supabase API requests (NEVER CACHE)
            urlPattern: /.*(?:supabase\.co)\/(?:rest|auth|storage|realtime)\/.*/i,
            handler: 'NetworkOnly'
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: 5173,
    host: true
  }
})
