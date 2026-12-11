import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command, isPreview }) => ({
  // Endereço no GitHub Pages. No desenvolvimento, o jogo fica na raiz.
  base: command === 'build' || isPreview ? '/godspire/' : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone-48.png', 'icone-180.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3}'] },
      manifest: {
        name: 'Godspire: Desafio dos Deuses',
        short_name: 'Godspire',
        description: 'Suba a torre de 100 andares erguida pelos deuses.',
        lang: 'pt-BR',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0c0f16',
        theme_color: '#0c0f16',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-mascara-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}));
