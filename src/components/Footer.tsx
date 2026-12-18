import React from 'react';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { navigate, settings } = useStore();

  return (
    <footer className="bg-[#090d16] text-slate-300 border-t border-slate-800">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="font-display text-xl font-bold text-white tracking-tight">MERIDIAN</div>
          <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-xs">
            {settings.tagline}. Built with precision tailoring, natural fabrics, and timeless menswear craftsmanship.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Departments</h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <button type="button" onClick={() => navigate('shop', { category: "Men's Clothing" })} className="hover:text-white transition-colors">
                Men&apos;s Clothing
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('shop', { category: 'Shirts' })} className="hover:text-white transition-colors">
                Shirts &amp; Trousers
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('shop', { category: 'Sneakers' })} className="hover:text-white transition-colors">
                Shoes &amp; Sneakers
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('shop', { category: 'Watches' })} className="hover:text-white transition-colors">
                Watches &amp; Accessories
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('shop', { category: 'Grooming Products' })} className="hover:text-white transition-colors">
                Grooming Products
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Client Services</h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <button type="button" onClick={() => navigate('track-order')} className="hover:text-white transition-colors">
                Track Your Order
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('account')} className="hover:text-white transition-colors">
                Account &amp; Order History
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('support')} className="hover:text-white transition-colors">
                Contact &amp; FAQ
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('cart')} className="hover:text-white transition-colors">
                Shopping Bag
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Store Management</h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <button type="button" onClick={() => navigate('admin')} className="hover:text-white transition-colors">
                Admin Dashboard
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('setup')} className="hover:text-white transition-colors">
                Google Sheets &amp; Apps Script Setup
              </button>
            </li>
            <li className="text-slate-400 pt-1">{settings.supportEmail}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>&copy; {new Date().getFullYear()} {settings.storeName}. All rights reserved.</span>
          <span>Cash on Delivery &amp; Express Shipping Nationwide</span>
        </div>
      </div>
    </footer>
  );
}
