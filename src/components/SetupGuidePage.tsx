import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Database, Link2, Terminal } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';

const SHEET_SCHEMA = [
  { name: 'Products', purpose: 'Product catalog, prices, discounts, sizes, colors, stock, ratings, status' },
  { name: 'Categories', purpose: '14 men’s product categories, slugs, display order' },
  { name: 'Users', purpose: 'Salted SHA-256 credentials, customer/admin roles, saved addresses, cart & wishlist' },
  { name: 'Orders', purpose: 'Order IDs, shipping details, coupon savings, payment method, fulfillment status' },
  { name: 'OrderItems', purpose: 'Line-item breakdown linked by Order ID' },
  { name: 'Customers', purpose: 'Customer directory, order counts, lifetime spend' },
  { name: 'Reviews', purpose: 'Product ratings, titles, comments, approval status' },
  { name: 'Coupons', purpose: 'Discount codes (MERIDIAN15, WELCOME10, FLAT25), rules, usage tracking' },
  { name: 'Inventory', purpose: 'SKUs, stock levels, low-stock thresholds, warehouse locations' },
  { name: 'WebsiteSettings', purpose: 'Store name, support email, WhatsApp number, shipping thresholds' },
  { name: 'ContactMessages', purpose: 'Customer support enquiries and newsletter subscriptions' },
];

export function SetupGuidePage() {
  const { backendConfig, healthData, refreshBackendData, showToast, navigate } = useStore();
  const [webAppUrl, setWebAppUrl] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [gsSource, setGsSource] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .getAppsScriptSource()
      .then(setGsSource)
      .catch(() => setGsSource('// Unable to load Code.gs preview. Open /google-apps-script/Code.gs directly.'));
  }, []);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnectError(null);
    setConnecting(true);
    try {
      const health = await api.connectAppsScript(webAppUrl.trim());
      await refreshBackendData();
      showToast('success', `Connected to Google Sheet "${health.spreadsheetName}".`);
    } catch (err) {
      setConnectError(err instanceof Error ? err.message : 'Unable to connect Apps Script URL.');
    } finally {
      setConnecting(false);
    }
  };

  const handleInitializeSheets = async () => {
    setInitializing(true);
    try {
      const res = await api.setupDatabase();
      await refreshBackendData();
      showToast('success', `Initialized all ${res.sheets.length} Google Sheets tabs & seed data.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Initialization failed.');
    } finally {
      setInitializing(false);
    }
  };

  const handleCopyCode = async () => {
    if (!gsSource) return;
    await navigator.clipboard.writeText(gsSource);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1e3a8a]">
          Google Sheets + Apps Script Integration
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#090d16] mt-1">
          Backend Deployment &amp; Connection Guide
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
          All storefront orders, accounts, inventory, coupons, reviews, and settings are stored directly in your Google Sheet via a Google Apps Script Web App REST API.
        </p>
      </div>

      {/* Connection Status & Live Endpoint Form */}
      <section className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 border border-slate-200 rounded-md p-6 bg-white space-y-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <Link2 className="w-5 h-5 text-[#1e3a8a]" />
              <h2 className="font-display text-lg font-bold text-[#090d16]">
                Connect Deployed Web App URL
              </h2>
            </div>
            <span
              className={`text-xs font-semibold ${
                backendConfig.configured ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {backendConfig.configured ? 'Connected' : 'Not Connected'}
            </span>
          </div>

          {backendConfig.configured && healthData && (
            <div className="p-4 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Live Spreadsheet: {healthData.spreadsheetName}</span>
              </div>
              <div className="font-mono">
                Sheets Present: {healthData.totalSheets} · Missing Required: {healthData.missingSheets.length}
              </div>
              {healthData.missingSheets.length > 0 && (
                <button
                  type="button"
                  onClick={handleInitializeSheets}
                  disabled={initializing}
                  className="mt-2 h-8 px-3 bg-[#090d16] text-white font-semibold rounded text-xs"
                >
                  {initializing ? 'Creating Sheets...' : 'Create All 11 Sheets & Seed Data Now'}
                </button>
              )}
              {healthData.missingSheets.length === 0 && !healthData.hasAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className="mt-2 h-8 px-3 bg-[#1e3a8a] text-white font-semibold rounded text-xs"
                >
                  Claim Initial Admin Account
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleConnect} className="space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              Google Apps Script Web App URL (/exec)
            </label>
            <input
              type="url"
              required
              value={webAppUrl}
              onChange={(e) => setWebAppUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
            />
            {connectError && <p className="text-xs text-red-600">{connectError}</p>}
            <button
              type="submit"
              disabled={connecting}
              className="h-10 px-5 bg-[#090d16] hover:bg-[#1e3a8a] text-white text-sm font-semibold rounded-md transition-colors"
            >
              {connecting ? 'Testing Connection...' : 'Test & Connect Web App URL'}
            </button>
          </form>

          <p className="text-xs text-slate-500 leading-relaxed">
            For permanent persistence across server restarts, add{' '}
            <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">
              APPS_SCRIPT_URL=&quot;https://script.google.com/macros/s/.../exec&quot;
            </code>{' '}
            to your environment variables / Secrets panel.
          </p>
        </div>

        {/* Step-by-Step Deployment Instructions */}
        <div className="lg:col-span-6 border border-slate-200 rounded-md p-6 bg-slate-50 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#090d16]">
            5-Step Deployment Walkthrough
          </h2>
          <ol className="space-y-3 text-sm text-slate-700 list-decimal list-inside">
            <li>
              Create a new blank Google Sheet in Google Drive (e.g., <span className="font-medium">MERIDIAN_Database</span>).
            </li>
            <li>
              In the Google Sheet menu, open <span className="font-semibold">Extensions → Apps Script</span>.
            </li>
            <li>
              Delete any default code in <code className="font-mono text-xs bg-white px-1.5 py-0.5 border rounded">Code.gs</code>, paste the complete backend code below, and click <span className="font-semibold">Save</span>.
            </li>
            <li>
              Select <code className="font-mono text-xs bg-white px-1.5 py-0.5 border rounded">setupDatabase</code> from the toolbar function dropdown and click <span className="font-semibold">Run</span> once (grant Sheets permissions when prompted). This creates all 11 sheets and seeds the initial men&apos;s catalog.
            </li>
            <li>
              Click <span className="font-semibold">Deploy → New deployment → Web app</span>. Set <span className="font-semibold">Execute as: Me</span> and <span className="font-semibold">Who has access: Anyone</span>. Copy the generated <code className="font-mono text-xs">/exec</code> URL and paste it on the left.
            </li>
          </ol>
        </div>
      </section>

      {/* 11 Google Sheets Database Architecture */}
      <section className="border border-slate-200 rounded-md bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <Database className="w-5 h-5 text-[#1e3a8a]" />
          <h2 className="font-display text-lg font-bold text-[#090d16]">
            11-Sheet Database Architecture
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:gap-px bg-slate-200">
          {SHEET_SCHEMA.map((sheet, idx) => (
            <div key={sheet.name} className="bg-white p-4">
              <div className="text-xs font-mono text-slate-400">0{idx + 1 < 10 ? idx + 1 : idx + 1}</div>
              <div className="text-sm font-bold text-[#090d16] mt-0.5">{sheet.name}</div>
              <div className="text-xs text-slate-600 mt-1 leading-relaxed">{sheet.purpose}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Copyable Code.gs Viewer */}
      <section className="border border-slate-200 rounded-md overflow-hidden bg-[#090d16] text-slate-100">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-blue-400" />
            <span className="font-mono text-sm font-semibold">google-apps-script/Code.gs</span>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="h-8 px-3.5 bg-slate-800 hover:bg-[#1e3a8a] text-xs font-semibold text-white rounded inline-flex items-center gap-1.5 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied Code.gs' : 'Copy Complete Script'}</span>
          </button>
        </div>
        <pre className="p-6 text-xs font-mono text-slate-300 overflow-x-auto max-h-[420px] leading-relaxed">
          {gsSource}
        </pre>
      </section>
    </main>
  );
}
