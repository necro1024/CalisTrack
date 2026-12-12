import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command }) => ({
  // Conserva la raíz habitual en desarrollo y usa el subpath del project site al compilar.
  base: command === 'serve' ? '/' : '/CalisTrack/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['calistrack-icon.svg'],
      manifest: {
        name: 'CalisTrack',
        short_name: 'CalisTrack',
        description: 'Seguimiento personal de entrenamiento.',
        lang: 'es',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#090909',
        theme_color: '#090909',
        icons: [{ src: 'calistrack-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,webp,png,jpg,jpeg}'],
        navigateFallback: 'index.html'
      }
    })
  ]
}));
