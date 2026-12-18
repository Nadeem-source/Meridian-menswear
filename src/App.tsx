/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AccountPage } from './components/AccountPage';
import { AdminDashboard } from './components/AdminDashboard';
import { CartPage, CheckoutPage, OrderConfirmationPage } from './components/CartCheckoutPages';
import { CartDrawer } from './components/CartDrawer';
import { CatalogPage } from './components/CatalogPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { ProductDetailPage } from './components/ProductDetailPage';
import { SetupGuidePage } from './components/SetupGuidePage';
import { SupportPage, TrackOrderPage } from './components/SupportTrackPages';
import { StoreProvider, useStore } from './context/StoreContext';

function AppShell() {
  const { view, toast } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#090d16]">
      <Navbar />

      <div className="flex-1">
        {view === 'home' && <HomePage />}
        {view === 'shop' && <CatalogPage />}
        {view === 'product' && <ProductDetailPage />}
        {view === 'cart' && <CartPage />}
        {view === 'checkout' && <CheckoutPage />}
        {view === 'order-confirmation' && <OrderConfirmationPage />}
        {view === 'account' && <AccountPage />}
        {view === 'track-order' && <TrackOrderPage />}
        {view === 'support' && <SupportPage />}
        {view === 'admin' && <AdminDashboard />}
        {view === 'setup' && <SetupGuidePage />}
      </div>

      <Footer />
      <CartDrawer />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-md shadow-lg border text-sm font-medium max-w-sm ${
            toast.type === 'error'
              ? 'bg-red-950 text-white border-red-800'
              : toast.type === 'success'
              ? 'bg-[#090d16] text-white border-slate-700'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
