import React, { useMemo, useState } from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'discount';

export function CatalogPage() {
  const {
    products,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
  } = useStore();

  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [maxPrice, setMaxPrice] = useState<number>(600);
  const [selectedSize, setSelectedSize] = useState<string>('All');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.availableSizes.forEach((s) => set.add(s)));
    return ['All', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (p.status !== 'Active') return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (p.sellingPrice > maxPrice) return false;
      if (inStockOnly && p.stockQuantity <= 0) return false;
      if (selectedSize !== 'All' && !p.availableSizes.includes(selectedSize)) return false;
      if (q) {
        const match =
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    switch (sortBy) {
      case 'price-asc':
        return [...list].sort((a, b) => a.sellingPrice - b.sellingPrice);
      case 'price-desc':
        return [...list].sort((a, b) => b.sellingPrice - a.sellingPrice);
      case 'rating':
        return [...list].sort((a, b) => b.rating - a.rating);
      case 'discount':
        return [...list].sort((a, b) => b.discountPercentage - a.discountPercentage);
      default:
        return list;
    }
  }, [products, selectedCategory, maxPrice, inStockOnly, selectedSize, searchQuery, sortBy]);

  const resetFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setMaxPrice(600);
    setSelectedSize('All');
    setInStockOnly(false);
    setSortBy('featured');
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header & Sort Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Storefront / {selectedCategory === 'All' ? 'All Menswear' : selectedCategory}
          </p>
          <h1 className="font-display text-3xl font-bold text-[#090d16] mt-1">
            {selectedCategory === 'All' ? 'Complete Men’s Catalog' : selectedCategory}
          </h1>
          <p className="text-sm text-slate-600 mt-1 font-mono tabular-nums">
            Showing {filteredProducts.length} of {products.filter((p) => p.status === 'Active').length} products
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden h-10 px-4 border border-slate-300 rounded-md text-sm font-medium inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Sort by</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-medium text-[#090d16] focus:outline-none focus:border-[#1e3a8a]"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Customer Rating</option>
              <option value="discount">Biggest Savings</option>
            </select>
          </label>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 mt-8">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 space-y-6 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="border border-slate-200 rounded-md p-5 space-y-6 bg-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#090d16]">
                <Filter className="w-4 h-4" />
                <span>Refine Selection</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#1e3a8a] hover:underline inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            {/* Search Filter */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Keyword</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by keyword..."
                  className="w-full h-9 pl-8 pr-3 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#1e3a8a]"
                />
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <h3 className="text-xs font-semibold text-slate-700 mb-2">Department</h3>
              <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className={`w-full text-left px-2.5 py-1.5 rounded text-sm transition-colors ${
                    selectedCategory === 'All'
                      ? 'bg-[#090d16] text-white font-medium'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  All Departments
                </button>
                {categories
                  .filter((c) => c.status === 'Active')
                  .map((cat) => (
                    <button
                      key={cat.categoryId}
                      type="button"
                      onClick={() => setSelectedCategory(cat.name)}
                      className={`w-full text-left px-2.5 py-1.5 rounded text-sm transition-colors ${
                        selectedCategory === cat.name
                          ? 'bg-[#090d16] text-white font-medium'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
              </div>
            </div>

            {/* Max Price Slider */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                <span>Maximum Price</span>
                <span className="font-mono tabular-nums">${maxPrice}</span>
              </div>
              <input
                type="range"
                min={50}
                max={600}
                step={10}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#1e3a8a]"
              />
            </div>

            {/* Size Filter */}
            <div>
              <h3 className="text-xs font-semibold text-slate-700 mb-2">Size</h3>
              <div className="flex flex-wrap gap-1.5">
                {allSizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                      selectedSize === sz
                        ? 'bg-[#090d16] text-white border-[#090d16]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Availability */}
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-2 border-t border-slate-100">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded border-slate-300 text-[#1e3a8a] focus:ring-[#1e3a8a]"
              />
              <span>In stock only</span>
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.productId} product={product} />
              ))}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-md p-12 text-center bg-slate-50">
              <h3 className="font-display text-xl font-semibold text-[#090d16]">
                No products match your current filters
              </h3>
              <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                Try clearing your search keyword, raising the maximum price filter, or exploring all men&apos;s departments.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 h-10 px-5 bg-[#090d16] text-white text-sm font-semibold rounded-md hover:bg-[#1e3a8a] transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
