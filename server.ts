import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

// In-memory runtime override when user tests a Web App URL in the Setup Guide before adding it to .env
let runtimeAppsScriptUrl = '';

function validateAppsScriptUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname !== 'script.google.com') return null;
    if (!parsed.pathname.startsWith('/macros/s/')) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getActiveAppsScriptUrl(): string | null {
  const envUrl = process.env.APPS_SCRIPT_URL?.trim();
  if (envUrl && validateAppsScriptUrl(envUrl)) {
    return envUrl;
  }
  if (runtimeAppsScriptUrl && validateAppsScriptUrl(runtimeAppsScriptUrl)) {
    return runtimeAppsScriptUrl;
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health & backend connection status
  app.get('/api/config', (_req, res) => {
    const activeUrl = getActiveAppsScriptUrl();
    const envConfigured = Boolean(process.env.APPS_SCRIPT_URL?.trim() && validateAppsScriptUrl(process.env.APPS_SCRIPT_URL));
    res.json({
      configured: Boolean(activeUrl),
      source: envConfigured ? 'env' : activeUrl ? 'runtime' : 'none',
      maskedUrl: activeUrl
        ? `${activeUrl.slice(0, 42)}...${activeUrl.slice(-10)}`
        : null,
    });
  });

  // Connect or test a deployed Google Apps Script Web App URL
  app.post('/api/config/apps-script', async (req, res) => {
    const rawUrl = String(req.body?.url || '').trim();
    const parsed = validateAppsScriptUrl(rawUrl);
    if (!parsed) {
      res.status(400).json({
        success: false,
        error: 'Please enter a valid Google Apps Script Web App URL starting with https://script.google.com/macros/s/ and ending with /exec.',
      });
      return;
    }

    try {
      const healthUrl = new URL(parsed.toString());
      healthUrl.searchParams.set('action', 'health');
      const upstream = await fetch(healthUrl.toString(), {
        method: 'GET',
        redirect: 'follow',
      });
      const text = await upstream.text();
      let payload: Record<string, unknown>;
      try {
        payload = JSON.parse(text);
      } catch {
        res.status(502).json({
          success: false,
          error: 'Apps Script returned HTML instead of JSON. Ensure deployment "Who has access" is set to "Anyone" and you copied the /exec URL.',
        });
        return;
      }

      if (!payload.success) {
        res.status(400).json({
          success: false,
          error: String(payload.error || 'Apps Script health check failed.'),
        });
        return;
      }

      runtimeAppsScriptUrl = parsed.toString();
      res.json({
        success: true,
        data: payload.data,
      });
    } catch (err) {
      res.status(502).json({
        success: false,
        error: err instanceof Error ? err.message : 'Unable to reach the Google Apps Script endpoint.',
      });
    }
  });

  // Serve Code.gs source cleanly for the Setup Guide
  app.get('/api/gas/source', (_req, res) => {
    try {
      const gsPath = path.resolve(__dirname, 'google-apps-script', 'Code.gs');
      const source = fs.readFileSync(gsPath, 'utf-8');
      res.json({ success: true, source });
    } catch {
      res.status(404).json({ success: false, error: 'Code.gs source file not found.' });
    }
  });

  // Proxy REST requests to Google Apps Script Web App
  app.post('/api/gas', async (req, res) => {
    const activeUrl = getActiveAppsScriptUrl();
    if (!activeUrl) {
      res.status(503).json({
        success: false,
        notConfigured: true,
        error: 'Google Apps Script backend is not connected yet. Open the Backend Setup Guide to deploy Code.gs and connect your Web App URL.',
      });
      return;
    }

    const action = String(req.body?.action || '').trim();
    if (!action) {
      res.status(400).json({ success: false, error: 'Missing API action.' });
      return;
    }

    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;

    const forwardPayload = {
      ...(typeof req.body === 'object' && req.body !== null ? req.body : {}),
      action,
      ...(bearerToken ? { token: bearerToken } : {}),
    };

    try {
      const upstream = await fetch(activeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(forwardPayload),
        redirect: 'follow',
      });

      const rawText = await upstream.text();
      let json: Record<string, unknown>;
      try {
        json = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          success: false,
          error: 'Received invalid JSON from Google Apps Script. Verify Web App permissions are set to "Anyone".',
        });
        return;
      }

      if (!json.success) {
        const statusCode = typeof json.code === 'number' && json.code >= 400 && json.code < 600 ? json.code : 400;
        res.status(statusCode).json(json);
        return;
      }

      res.json(json);
    } catch (err) {
      res.status(502).json({
        success: false,
        error: err instanceof Error ? err.message : 'Failed to communicate with Google Apps Script Web App.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
