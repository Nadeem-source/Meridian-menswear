import React, { useMemo, useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { resolveProductImage } from '../data/catalog';
import { useStore } from '../context/StoreContext';

export function Navbar() {
  const {
    view,
    navigate,
    products,
    categories,
    selectedCategory,
    searchQuery,
    setSearchQuery,
    cartCount,
    setIsCartDrawerOpen,
    wishlist,
    user,
    settings,
    backendConfig,
  } = useStore();

  const [promoDismissed, setPromoDismissed] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const liveSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.status === 'Active' &&
          (p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [products, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    navigate('shop', { category: 'All' });
  };

  const showCategoryStrip = view === 'home' || view === 'shop' || view === 'product';

  return (
    <div className="sticky top-0 z-40 bg-white border-b border-slate-200">
      {/* Slim Dismissible Promo Banner (<= 36px) */}
      {!promoDismissed && (
        <div className="bg-[#090d16] text-slate-100 text-xs h-9 px-4 flex items-center justify-between">
          <div className="flex-1 text-center truncate px-4 tracking-wide">
            {settings.promoBannerText}
          </div>
          <button
            type="button"
            onClick={() => setPromoDismissed(true)}
            aria-label="Dismiss announcement"
            className="text-slate-400 hover:text-white p-1 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main 3-Zone Top Header */}
      <header className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 -ml-2 text-slate-800 hover:bg-slate-100 rounded-md"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-xl font-bold tracking-tight text-[#090d16] whitespace-nowrap shrink-0"
          >
            MERIDIAN
          </button>
        </div>

        {/* Zone 2: Primary Navigation + Search */}
        <div className="hidden lg:flex items-center gap-7 flex-1 justify-center min-w-0">
          <nav className="flex items-center gap-6 text-sm font-medium text-slate-700 shrink-0">
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'All' })}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#1e3a8a] ${
                view === 'shop' ? 'text-[#1e3a8a] font-semibold' : ''
              }`}
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => navigate('track-order')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#1e3a8a] ${
                view === 'track-order' ? 'text-[#1e3a8a] font-semibold' : ''
              }`}
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => navigate('support')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#1e3a8a] ${
                view === 'support' ? 'text-[#1e3a8a] font-semibold' : ''
              }`}
            >
              Support
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#1e3a8a] ${
                view === 'admin' ? 'text-[#1e3a8a] font-semibold' : ''
              }`}
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => navigate('setup')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#1e3a8a] ${
                view === 'setup' ? 'text-[#1e3a8a] font-semibold' : ''
              }`}
            >
              {backendConfig.configured ? 'Sheets Synced' : 'Sheets Setup'}
            </button>
          </nav>

          {/* Search Bar with Live Suggestions */}
          <div className="relative flex-1 max-w-md">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shirts, jackets, watches, shoes..."
                aria-label="Search menswear products"
                className="w-full h-9 pl-9 pr-8 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#1e3a8a] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-md shadow-lg overflow-hidden z-50">
                {liveSuggestions.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {liveSuggestions.map((item) => (
                      <button
                        key={item.productId}
                        type="button"
                        onMouseDown={() => {
                          setSearchFocused(false);
                          navigate('product', { productId: item.productId });
                        }}
                        className="w-full px-3 py-2.5 flex items-center gap-3 hover:bg-slate-50 text-left transition-colors"
                      >
                        <img
                          src={resolveProductImage(item)}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 object-cover rounded bg-slate-100 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-slate-900 truncate">{item.name}</div>
                          <div className="text-xs text-slate-500">{item.category}</div>
                        </div>
                        <div className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                          ${item.sellingPrice}
                        </div>
                      </button>
                    ))}
                    <button
                      type="button"
                      onMouseDown={() => {
                        setSearchFocused(false);
                        navigate('shop', { category: 'All' });
                      }}
                      className="w-full px-3 py-2 text-xs font-medium text-[#1e3a8a] bg-slate-50 hover:bg-slate-100 text-center"
                    >
                      View all search results for &ldquo;{searchQuery}&rdquo;
                    </button>
                  </div>
                ) : (
                  <div className="p-4 text-sm text-slate-500 text-center">
                    No matching items found. Try &ldquo;Blazer&rdquo;, &ldquo;Sneakers&rdquo;, or &ldquo;Watch&rdquo;.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Zone 3: Primary User & Bag Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('account')}
            className="h-9 px-2.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-[#1e3a8a] rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            aria-label="Account"
          >
            <User className="w-4 h-4" />
            <span className="hidden sm:inline">{user ? user.name.split(' ')[0] : 'Sign In'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('account')}
            className="h-9 px-2.5 flex items-center gap-1 text-sm font-medium text-slate-700 hover:text-[#1e3a8a] rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            aria-label="Wishlist"
          >
            <Heart className="w-4 h-4" />
            <span className="font-mono tabular-nums text-xs">{wishlist.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCartDrawerOpen(true)}
            className="h-9 px-4 flex items-center gap-2 text-sm font-medium text-white bg-[#090d16] hover:bg-[#1e3a8a] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bag</span>
            <span className="font-mono tabular-nums text-xs bg-white/15 px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Search & Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search men's catalog..."
              className="w-full h-10 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-md"
            />
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('shop', { category: 'All' });
              }}
              className="py-2.5 px-3 text-left rounded-md bg-slate-50 text-slate-900"
            >
              Shop All
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('track-order');
              }}
              className="py-2.5 px-3 text-left rounded-md bg-slate-50 text-slate-900"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('support');
              }}
              className="py-2.5 px-3 text-left rounded-md bg-slate-50 text-slate-900"
            >
              Support & FAQ
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('admin');
              }}
              className="py-2.5 px-3 text-left rounded-md bg-slate-50 text-slate-900"
            >
              Admin Console
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('setup');
              }}
              className="py-2.5 px-3 text-left rounded-md bg-blue-50 text-[#1e3a8a] col-span-2"
            >
              {backendConfig.configured ? 'Google Sheets Connected' : 'Connect Google Sheets Backend'}
            </button>
          </div>
        </div>
      )}

      {/* Men's Category Quick-Nav Strip */}
      {showCategoryStrip && (
        <div className="border-t border-slate-100 bg-slate-50/70">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center gap-5 overflow-x-auto text-xs font-medium text-slate-600 no-scrollbar">
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'All' })}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                view === 'shop' && selectedCategory === 'All'
                  ? 'border-[#1e3a8a] text-[#090d16] font-semibold'
                  : 'border-transparent hover:text-[#090d16]'
              }`}
            >
              All Men&apos;s
            </button>
            {categories
              .filter((c) => c.status === 'Active')
              .map((cat) => (
                <button
                  key={cat.categoryId}
                  type="button"
                  onClick={() => navigate('shop', { category: cat.name })}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    view === 'shop' && selectedCategory === cat.name
                      ? 'border-[#1e3a8a] text-[#090d16] font-semibold'
                      : 'border-transparent hover:text-[#090d16]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
