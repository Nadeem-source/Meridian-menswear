import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_REDIRECT_HOSTS = new Set([
  'script.google.com',
  'script.googleusercontent.com',
]);

// In-memory runtime override when testing a Web App URL before adding APPS_SCRIPT_URL to env.
// On serverless deployments (such as Vercel), configure APPS_SCRIPT_URL in environment variables.
let runtimeAppsScriptUrl = '';

function validateAppsScriptUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname !== 'script.google.com') return null;
    if (parsed.port || parsed.username || parsed.password || parsed.search || parsed.hash) return null;
    if (!parsed.pathname.startsWith('/macros/s/') || !parsed.pathname.endsWith('/exec')) return null;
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

async function safeFetchAppsScript(
  targetUrl: string,
  init: { method: 'GET' | 'POST'; headers?: Record<string, string>; body?: string }
): Promise<Response> {
  let currentUrl = new URL(targetUrl);
  let method: 'GET' | 'POST' = init.method;
  let body = init.body;
  let headers = init.headers;

  for (let hop = 0; hop < 5; hop++) {
    if (currentUrl.protocol !== 'https:' || !ALLOWED_REDIRECT_HOSTS.has(currentUrl.hostname)) {
      throw new Error('Blocked redirect to an untrusted host.');
    }

    const response = await fetch(currentUrl.toString(), {
      method,
      headers,
      body: method === 'POST' ? body : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) return response;
      currentUrl = new URL(location, currentUrl);
      // Google Apps Script responds to POST with a 302 redirect to a GET echo URL.
      if (response.status === 301 || response.status === 302 || response.status === 303) {
        method = 'GET';
        body = undefined;
        headers = undefined;
      }
      continue;
    }

    return response;
  }

  throw new Error('Too many redirects from Google Apps Script.');
}

function resolveAppsScriptSourcePath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'google-apps-script', 'Code.gs'),
    path.resolve(__dirname, '..', 'google-apps-script', 'Code.gs'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health & backend connection status
  app.get('/api/config', (_req, res) => {
    const activeUrl = getActiveAppsScriptUrl();
    const envConfigured = Boolean(
      process.env.APPS_SCRIPT_URL?.trim() && validateAppsScriptUrl(process.env.APPS_SCRIPT_URL)
    );
    res.json({
      configured: Boolean(activeUrl),
      source: envConfigured ? 'env' : activeUrl ? 'runtime' : 'none',
      maskedUrl: activeUrl ? 'https://script.google.com/macros/s/…/exec' : null,
    });
  });

  // Connect or test a deployed Google Apps Script Web App URL
  app.post('/api/config/apps-script', async (req, res) => {
    if (process.env.APPS_SCRIPT_URL?.trim() && validateAppsScriptUrl(process.env.APPS_SCRIPT_URL)) {
      res.status(409).json({
        success: false,
        error: 'APPS_SCRIPT_URL is managed by your environment variables and cannot be overwritten from the client.',
      });
      return;
    }

    const rawUrl = String(req.body?.url || '').trim();
    const parsed = validateAppsScriptUrl(rawUrl);
    if (!parsed) {
      res.status(400).json({
        success: false,
        error:
          'Please enter a valid Google Apps Script Web App URL starting with https://script.google.com/macros/s/ and ending with /exec.',
      });
      return;
    }

    try {
      const healthUrl = new URL(parsed.toString());
      healthUrl.searchParams.set('action', 'health');
      const upstream = await safeFetchAppsScript(healthUrl.toString(), { method: 'GET' });
      const text = await upstream.text();
      let payload: Record<string, unknown>;
      try {
        payload = JSON.parse(text);
      } catch {
        res.status(502).json({
          success: false,
          error:
            'Apps Script returned HTML instead of JSON. Ensure deployment "Who has access" is set to "Anyone" and you copied the /exec URL.',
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
      const gsPath = resolveAppsScriptSourcePath();
      if (!gsPath) {
        res.status(404).json({ success: false, error: 'Code.gs source file not found.' });
        return;
      }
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
        error:
          'Google Apps Script backend is not connected yet. Open the Backend Setup Guide to deploy Code.gs and connect your Web App URL.',
      });
      return;
    }

    const action = typeof req.body?.action === 'string' ? req.body.action.trim() : '';
    if (!action || action.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(action)) {
      res.status(400).json({ success: false, error: 'Missing or invalid API action.' });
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
      const upstream = await safeFetchAppsScript(activeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(forwardPayload),
      });

      const rawText = await upstream.text();
      let json: Record<string, unknown>;
      try {
        json = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          success: false,
          error:
            'Received invalid JSON from Google Apps Script. Verify Web App permissions are set to "Anyone".',
        });
        return;
      }

      if (!json.success) {
        const statusCode =
          typeof json.code === 'number' && json.code >= 400 && json.code < 600 ? json.code : 400;
        res.status(statusCode).json(json);
        return;
      }

      res.json(json);
    } catch (err) {
      res.status(502).json({
        success: false,
        error:
          err instanceof Error
            ? err.message
            : 'Failed to communicate with Google Apps Script Web App.',
      });
    }
  });

  return app;
}

export default createApiApp();
