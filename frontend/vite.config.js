import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const backend = path.resolve(here, '../backend/src');

// `npm run build:static` builds a self-contained demo (for GitHub Pages): the
// backend router runs in the browser with localStorage and the offline AI rules.
function staticDemo() {
  const swap = {
    [path.join(backend, 'store.js')]: path.join(here, 'src/static/store.js'),
    [path.join(backend, 'photos.js')]: path.join(here, 'src/static/photos.js'),
  };
  return {
    name: 'aslireview-static-demo',
    enforce: 'pre',
    async resolveId(source, importer, opts) {
      if (source === 'node:crypto') return path.join(here, 'src/static/crypto.js');
      if (source === '@anthropic-ai/bedrock-sdk') return path.join(here, 'src/static/bedrock-stub.js');
      if (importer?.startsWith(backend) && source.startsWith('.')) {
        const full = path.resolve(path.dirname(importer), source);
        if (swap[full]) return swap[full];
      }
      return null;
    },
  };
}

// Normal build talks to the real API, so the in-browser router is never bundled.
function noBrowserRouter() {
  return {
    name: 'aslireview-no-browser-router',
    enforce: 'pre',
    resolveId(source) {
      return source.endsWith('backend/src/router.js') ? '\0router-stub' : null;
    },
    load(id) {
      return id === '\0router-stub' ? 'export const handle = null;' : null;
    },
  };
}

export default defineConfig(({ mode }) => {
  const isStatic = mode === 'static';
  return {
    base: isStatic ? './' : '/',
    plugins: [react(), ...(isStatic ? [staticDemo()] : [noBrowserRouter()])],
    define: isStatic ? { 'process.env': '{"AI_MODE":"offline"}', 'import.meta.env.VITE_STATIC': 'true' } : {},
    server: { proxy: { '/api': 'http://localhost:8787' } },
  };
});
