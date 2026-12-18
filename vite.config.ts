import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages liefert die App unter /Lernapp/ aus (wie beim Lern-Tracker).
const BASE = '/Lernapp/'

export default defineConfig({
  base: BASE,
  // Inhalte werden mitgebündelt; KaTeX + React allein liegen schon bei ~550 kB.
  build: { chunkSizeWarningLimit: 1500 },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Abi Lernapp',
        short_name: 'Abi',
        description: 'Karten und Übungsaufgaben fürs Abitur, nach Themen sortiert.',
        lang: 'de',
        theme_color: '#191919',
        background_color: '#191919',
        display: 'standalone',
        orientation: 'portrait',
        start_url: BASE,
        scope: BASE,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Inhalte und Schriften mit in den Cache, damit die App offline vollständig ist.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
})
