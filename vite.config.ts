import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { defineConfig } from 'vite';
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

const meta = readBuildMetadata();

export default defineConfig({
  plugins: [react(), tailwindcss()],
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
