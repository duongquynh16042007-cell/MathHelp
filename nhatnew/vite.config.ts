import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STATIC_PAGES = [
  'index.html',
  'app.html',
  'login.html',
  'register.html',
  'settings.html',
];

const STATIC_DIRS = ['css', 'js', 'assets/images'];

export default defineConfig({
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        STATIC_PAGES.map((page) => [page.replace(/\.html$/, ''), path.resolve(__dirname, page)]),
      ),
    },
  },
  plugins: [
    {
      name: 'copy-mathhelp-static-assets',
      apply: 'build',
      closeBundle(error?: Error): void {
        if (error) return;
        const distDir = path.resolve(__dirname, 'dist');
        if (!fs.existsSync(distDir)) {
          fs.mkdirSync(distDir, { recursive: true });
        }
        // Copy exact unbundled HTML, CSS, JS, and images into dist/ so
        // classic <script src="js/..."> tags resolve identically in production.
        for (const page of STATIC_PAGES) {
          const src = path.resolve(__dirname, page);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, path.resolve(distDir, page));
          }
        }
        for (const dir of STATIC_DIRS) {
          const srcDir = path.resolve(__dirname, dir);
          const dstDir = path.resolve(distDir, dir);
          if (fs.existsSync(srcDir)) {
            fs.cpSync(srcDir, dstDir, { recursive: true, force: true });
          }
        }
      },
    },
  ],
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
