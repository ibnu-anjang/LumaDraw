import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function readBuildMetadata(): { appVersion: string; gitRev: string; buildId: string } {
  let appVersion = '1.3.0';
  try {
    const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
      version?: string;
    };
    if (pkg.version) appVersion = pkg.version;
  } catch {
    // Fallback cleanly
  }

  const buildId = Date.now().toString(36);
  let gitRev = process.env.LUMADRAW_GIT_REV || '';
  if (!gitRev) {
    try {
      gitRev = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim();
    } catch {
      gitRev = buildId;
    }
  }

  return { appVersion, gitRev, buildId };
}

function normalizeBasePath(raw?: string): string {
  if (!raw) return '/';
  let p = raw.trim();
  if (!p.startsWith('/')) p = `/${p}`;
  if (!p.endsWith('/')) p = `${p}/`;
  return p;
}

const meta = readBuildMetadata();

function lumadrawPwaPlugin(buildId: string): Plugin {
  let outDir = 'dist';
  let rootDir = process.cwd();
  let basePath = '/';

  return {
    name: 'lumadraw-pwa-stamp',
    apply: 'build',
    configResolved(config: ResolvedConfig) {
      rootDir = config.root;
      outDir = config.build.outDir;
      basePath = normalizeBasePath(config.base);
    },
    closeBundle() {
      const distPath = path.resolve(rootDir, outDir);
      const swPath = path.join(distPath, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const assetsDir = path.join(distPath, 'assets');
      const assetFiles = fs.existsSync(assetsDir)
        ? fs
            .readdirSync(assetsDir)
            .filter((name) => name.endsWith('.js') || name.endsWith('.css'))
            .sort()
            .map((name) => `${basePath}assets/${name}`)
        : [];

      const precacheUrls = [
        basePath,
        `${basePath}index.html`,
        `${basePath}manifest.webmanifest`,
        `${basePath}lumadraw-192.png`,
        `${basePath}lumadrawlogo.png`,
        ...assetFiles,
      ];

      const raw = fs.readFileSync(swPath, 'utf8');
      const stamped = raw
        .replace(/__LUMADRAW_SW_BUILD__/g, buildId)
        .replace(/__LUMADRAW_SW_PRECACHE__/g, JSON.stringify(precacheUrls));
      fs.writeFileSync(swPath, stamped, 'utf8');
    },
  };
}

export default defineConfig({
  base: normalizeBasePath(process.env.VITE_BASE_PATH),
  plugins: [react(), tailwindcss(), lumadrawPwaPlugin(meta.buildId)],
  define: {
    __LUMADRAW_BUILD_ID__: JSON.stringify(meta.buildId),
    __LUMADRAW_APP_VERSION__: JSON.stringify(meta.appVersion),
    __LUMADRAW_GIT_REV__: JSON.stringify(meta.gitRev),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/xlsx')) return 'xlsx';
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/lucide-react')) return 'icons';
          if (id.includes('node_modules/react-easy-crop')) return 'cropper';
        },
      },
    },
  },
});
