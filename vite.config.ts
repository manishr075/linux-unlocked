import { writeReferencePages } from './scripts/atlas-pages.ts';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  const basePath = process.env.VITE_BASE_PATH || '/';

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg'],
        manifest: {
          name: 'Linux Unlocked',
          short_name: 'LinuxUnlocked',
          description:
            'Try a real Linux desktop in your browser, check essential apps, compare distributions and make a backup-first switch plan.',
          theme_color: '#0b0c0b',
          background_color: '#0b0c0b',
          display: 'standalone',
          start_url: basePath,
          scope: basePath,
          icons: [
            {
              src: `${basePath}favicon.svg`,
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any maskable',
            },
          ],
        },
        workbox: {
          navigateFallback: `${basePath}index.html`,
          navigateFallbackDenylist: [/^\/api\//, /\/machine\//],
          // React supplies the offline Atlas from one shell. Deep-link HTML is for
          // direct online visits and crawlers. Keep the VM and WebGL off the cold path.
          globPatterns: ['index.html', 'community-credits.txt', '**/*.{js,css,svg,woff2,png,jpg,webp}'],
          globIgnores: [
            '**/machine/**', '**/vendor-three*.js', '**/controller-*.js',
            '**/*-latin-ext-*.woff2', '**/*-vietnamese-*.woff2',
          ],
          runtimeCaching: [{
            urlPattern: /\/assets\/(?:(?:vendor-three(?:-core)?|controller)-[\w-]+\.js|framework-13-[\w-]+\.glb)$/,
            handler: 'CacheFirst',
            options: { cacheName: 'linux-workstation', expiration: { maxEntries: 9 } },
          }],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          writeReferencePages(distDir, basePath);
          // Serve shareable links directly, including filters and terminal examples.
          for (const route of ['try', 'games', 'terminal']) {
            const folder = path.join(distDir, route);
            fs.mkdirSync(folder, { recursive: true });
            fs.copyFileSync(path.join(distDir, 'index.html'), path.join(folder, 'index.html'));
          }
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules\/(react|react-dom|react-router|scheduler)/,
                priority: 30,
              },
              {
                name: 'vendor-three-core',
                test: /node_modules\/three\/build\/three\.core/,
                priority: 22,
              },
              {
                name: 'vendor-three',
                test: /node_modules\/three/,
                priority: 20,
              },
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
