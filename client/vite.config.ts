import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * Link previews (LinkedIn, Facebook, Slack) need absolute addresses. Set VITE_PUBLIC_URL to the site's
 * address (for example https://outflow.example.com) when building, and the share tags in index.html get it.
 * Without it they stay relative, which most previews ignore.
 */
function shareTags(publicUrl: string | undefined): Plugin {
  const base = publicUrl?.replace(/\/+$/, '');
  return {
    name: 'outflow-share-tags',
    transformIndexHtml(html) {
      if (!base) return html;
      return html
        .replace('content="/og.png"', `content="${base}/og.png"`)
        .replace('<meta property="og:type"', `<meta property="og:url" content="${base}/" />\n    <meta property="og:type"`);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), shareTags(env.VITE_PUBLIC_URL)],
    server: { proxy: { '/api': 'http://localhost:3000' } },
  };
});
