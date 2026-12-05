import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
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
          const rootDir = import.meta.dirname;
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          // Preserve single-file standalone HTML outputs (no external JS/CSS/config files)
          const extractedAssetsDir = path.resolve(distDir, 'assets');
          if (fs.existsSync(extractedAssetsDir)) {
            fs.rmSync(extractedAssetsDir, {recursive: true, force: true});
          }
          for (const htmlFile of ['index.html', 'user.html', 'admin.html']) {
            const srcHtml = path.resolve(rootDir, htmlFile);
            const destHtml = path.resolve(distDir, htmlFile);
            if (fs.existsSync(srcHtml)) {
              fs.copyFileSync(srcHtml, destHtml);
            }
          }

          // Also create/refresh standalone production/ folder with HTML + used images + PWA assets
          const prodDir = path.resolve(rootDir, 'production');
          const prodImagesDir = path.resolve(prodDir, 'images');
          fs.mkdirSync(prodImagesDir, {recursive: true});

          const usedImages = new Set<string>();
          const toProductionHtml = (rawHtml: string): string => {
            const converted = rawHtml.replace(
              /\.?\/src\/assets\/images\/([a-zA-Z0-9_.-]+)/g,
              (_m, fileName: string) => {
                usedImages.add(fileName);
                return `./images/${fileName}`;
              }
            );
            return converted
              .replaceAll('href="/icon.svg"', 'href="./icon.svg"')
              .replaceAll('href="/apple-touch-icon.png"', 'href="./apple-touch-icon.png"')
              .replaceAll('href="/manifest.webmanifest"', 'href="./manifest.webmanifest"')
              .replaceAll('.register("/sw.js"', '.register("./sw.js"');
          };

          for (const htmlFile of ['index.html', 'user.html', 'admin.html']) {
            const srcHtml = path.resolve(rootDir, htmlFile);
            if (fs.existsSync(srcHtml)) {
              const raw = fs.readFileSync(srcHtml, 'utf8');
              fs.writeFileSync(path.resolve(prodDir, htmlFile), toProductionHtml(raw), 'utf8');
            }
          }

          const srcImagesDir = path.resolve(rootDir, 'src/assets/images');
          for (const imgFile of usedImages) {
            const srcImg = path.resolve(srcImagesDir, imgFile);
            if (fs.existsSync(srcImg)) {
              fs.copyFileSync(srcImg, path.resolve(prodImagesDir, imgFile));
            }
          }

          const publicDir = path.resolve(rootDir, 'public');
          for (const pwaIcon of [
            'icon.svg',
            'apple-touch-icon.png',
            'pwa-192x192.png',
            'pwa-512x512.png',
            'pwa-maskable-512x512.png',
          ]) {
            const srcIcon = path.resolve(publicDir, pwaIcon);
            if (fs.existsSync(srcIcon)) {
              fs.copyFileSync(srcIcon, path.resolve(prodDir, pwaIcon));
            }
          }

          const srcManifest = path.resolve(publicDir, 'manifest.webmanifest');
          if (fs.existsSync(srcManifest)) {
            const manifestRaw = fs.readFileSync(srcManifest, 'utf8')
              .replaceAll('"/"', '"./"')
              .replaceAll('"/pwa-', '"./pwa-')
              .replaceAll('"/icon.svg"', '"./icon.svg"');
            fs.writeFileSync(path.resolve(prodDir, 'manifest.webmanifest'), manifestRaw, 'utf8');
          }

          const srcSw = path.resolve(publicDir, 'sw.js');
          if (fs.existsSync(srcSw)) {
            const swRaw = fs.readFileSync(srcSw, 'utf8')
              .replaceAll('"/"', '"./"')
              .replaceAll('"/index.html"', '"./index.html"')
              .replaceAll('"/user.html"', '"./user.html"')
              .replaceAll('"/manifest.webmanifest"', '"./manifest.webmanifest"')
              .replaceAll('"/icon.svg"', '"./icon.svg"')
              .replaceAll('"/pwa-192x192.png"', '"./pwa-192x192.png"')
              .replaceAll('"/pwa-512x512.png"', '"./pwa-512x512.png"')
              .replaceAll('"/apple-touch-icon.png"', '"./apple-touch-icon.png"');
            fs.writeFileSync(path.resolve(prodDir, 'sw.js'), swRaw, 'utf8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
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
