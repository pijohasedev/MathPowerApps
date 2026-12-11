import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Dev-only middleware that proxies OpenAI-compatible AI requests from localhost
 * so custom endpoints work without browser CORS blocks or deployed Cloud Functions.
 */
function aiDevProxyPlugin() {
  return {
    name: 'ai-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/__ai-proxy', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: { message: 'Method not allowed' } }));
          return;
        }

        try {
          req.setEncoding('utf8');
          let rawBody = '';
          for await (const chunk of req) {
            rawBody += chunk;
          }
          const body = JSON.parse(rawBody || '{}');
          const { targetUrl, apiKey, model, messages, temperature = 0.1 } = body;

          if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: { message: 'URL endpoint tidak sah. Mesti bermula dengan http:// atau https://.' } }));
            return;
          }

          const headers = { 'Content-Type': 'application/json' };
          if (apiKey && String(apiKey).trim()) {
            headers['Authorization'] = `Bearer ${String(apiKey).trim()}`;
          }

          const payload = { messages, temperature };
          if (model && String(model).trim()) {
            payload.model = String(model).trim();
          }

          const upstream = await fetch(targetUrl, {
            method: 'POST',
            headers,
            body: JSON.stringify(payload),
          });

          const rawText = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
          res.end(rawText);
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: { message: err?.message || 'Gagal menghubungi endpoint sasaran dari pelayan dev.' } }));
        }
      });
    },
  };
}

function versionManifestPlugin() {
  const buildId = new Date().toISOString();
  return {
    name: 'version-manifest',
    config() {
      return {
        define: {
          'import.meta.env.VITE_APP_BUILD_ID': JSON.stringify(buildId),
        },
      };
    },
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.end(JSON.stringify({ buildId }));
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ buildId }),
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), aiDevProxyPlugin(), versionManifestPlugin()],
})
