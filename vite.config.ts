import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {getPublicSiteUrl} from './scripts/site-url.mjs';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

function escapeHtmlAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function siteMetadataPlugin(siteUrl: string | null) {
  const description =
    'Free, ad-free tools to convert and edit audio, video, and images in your browser. Files stay on your device—no uploads. Use offline after assets load.';

  return {
    name: 'offline-studio-site-metadata',
    transformIndexHtml(html: string) {
      const locationMetadata = siteUrl
        ? `<link rel="canonical" href="${escapeHtmlAttribute(siteUrl)}" />\n    <meta property="og:url" content="${escapeHtmlAttribute(siteUrl)}" />`
        : '';
      const structuredData = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Offline Studio',
        description,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Any',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        featureList: [
          'Audio and video editing and conversion',
          'Batch image conversion',
          'Local browser processing with no file uploads',
          'No advertisements',
          'Offline use after required assets are cached',
        ],
        ...(siteUrl ? {url: siteUrl} : {}),
      });
      const headMetadata = `${locationMetadata}\n    <script type="application/ld+json">${structuredData}</script>`;
      return html.replace('</head>', `    ${headMetadata}\n  </head>`);
    },
  };
}

export default defineConfig(() => {
  const siteUrl = getPublicSiteUrl();
  const basePath = siteUrl ? new URL(siteUrl).pathname : '/';
  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      siteMetadataPlugin(siteUrl),
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png', 'ffmpeg-core-license.txt'],
        manifest: {
          id: basePath,
          name: 'Offline Studio',
          short_name: 'Offline Studio',
          description: 'Free, ad-free browser tools for editing audio, video, and images privately on your device.',
          theme_color: '#0b1221',
          background_color: '#0b1221',
          display: 'standalone',
          start_url: basePath,
          scope: basePath,
          icons: [
            {
              src: `${basePath}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${basePath}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${basePath}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /\/(?:assets\/)?ffmpeg-core-[^/]+\.wasm$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'ffmpeg-wasm-core-cache',
                expiration: {
                  maxEntries: 1,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    // Exclude FFmpeg from Vite pre-bundling so worker & WASM loading never hangs silently.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
      exclude: ['@ffmpeg/ffmpeg'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': projectRoot,
      },
    },
  };
});
