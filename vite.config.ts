import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const pdfLegacyWorkerSrc = path.resolve(
  import.meta.dirname,
  'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.js'
);

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      legacy({
        // Support stock Android 8.0 WebView (Chrome ~58-61) with NO Google updates
        targets: ['Android >= 6', 'Chrome >= 60'],
        modernTargets: 'chrome >= 60, chromeAndroid >= 60',
        modernPolyfills: true,
        renderLegacyChunks: true,
      }),
      // Serve & bundle PDF.js classic legacy worker at /pdf.worker.min.js
      {
        name: 'copy-pdfjs-legacy-worker',
        configureServer(server) {
          server.middlewares.use('/pdf.worker.min.js', (_req, res) => {
            if (fs.existsSync(pdfLegacyWorkerSrc)) {
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.end(fs.readFileSync(pdfLegacyWorkerSrc));
            } else {
              res.statusCode = 404;
              res.end('PDF worker not found');
            }
          });
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          if (fs.existsSync(distDir) && fs.existsSync(pdfLegacyWorkerSrc)) {
            fs.copyFileSync(pdfLegacyWorkerSrc, path.resolve(distDir, 'pdf.worker.min.js'));
          }
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'pdf.worker.min.js',
        ],
        manifest: {
          id: '/',
          name: 'قَصّ ستوديو PDF | PDF Crop Studio',
          short_name: 'PDF Crop',
          description:
            'عارض ملفات PDF احترافي ونظام قص دقيق متعدد الأدوات مع إدارة النتائج والتكامل مع Google Drive.',
          theme_color: '#2563eb',
          background_color: '#0f172a',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          dir: 'rtl',
          lang: 'ar',
          categories: ['productivity', 'utilities'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          file_handlers: [
            {
              action: '/',
              accept: {
                'application/pdf': ['.pdf'],
              },
            },
          ],
        },
        workbox: {
          mode: 'development',
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs still resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    build: {
      // Prevent Vite 8's LightningCSS minifier from rewriting html[dir="rtl"] to :is(:lang(...))
      // or stripping vh/overflow/grid-gap fallbacks needed by Android 8.0 WebView (Chrome 60).
      cssMinify: false,
      chunkSizeWarningLimit: 1200,
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
