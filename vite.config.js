import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/icon-192.svg', 'icons/icon-512.svg'],
      manifest: {
        name: 'InMind Admin',
        short_name: 'InMindAdmin',
        description: 'Admin Console for InMind App',
        theme_color: '#1a5276',
        background_color: '#f0f4f8',
        display: 'standalone',
        icons: [
          {
            src: '/icons/icon-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml'
          },
          {
            src: '/icons/icon-512.svg',
            sizes: '512x512',
            type: 'image/svg+xml'
          }
        ]
      }
    })
  ],
  server: {
    // 5180, not 5174: inmind-app falls back to 5174 when 5173 is taken,
    // and the two dev servers would shadow each other on the same origin.
    port: 5180,
  },
})
