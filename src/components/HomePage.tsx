import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Star, Truck } from 'lucide-react';
import { MENS_IMAGES } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { api, ApiError } from '../services/api';
import { ProductCard } from './ProductCard';

type ShowcaseTab = 'trending' | 'bestseller' | 'new' | 'featured';

export function HomePage() {
  const { navigate, products, categories, reviews, backendConfig, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('trending');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);
  const [newsletterMessage, setNewsletterMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showcasedProducts = useMemo(() => {
    const active = products.filter((p) => p.status === 'Active');
    const tagged = active.filter((p) => p.tags.includes(activeTab));
    return (tagged.length >= 4 ? tagged : active).slice(0, 4);
  }, [products, activeTab]);

  const categorySpotlights = useMemo(
    () => [
      {
        title: "Men's Clothing & Tailoring",
        category: "Men's Clothing",
        subtitle: 'Wool blazers, crisp shirts & structured trousers',
        image: MENS_IMAGES.essentialsShirts,
      },
      {
        title: 'Outerwear & Selvedge Denim',
        category: 'Jackets',
        subtitle: 'Boiled wool overshirts & 13oz Japanese denim',
        image: MENS_IMAGES.casualOuterwear,
      },
      {
        title: 'Footwear & Court Sneakers',
        category: 'Sneakers',
        subtitle: 'Full-grain Italian leather sneakers & suede boots',
        image: MENS_IMAGES.footwearSneakers,
      },
      {
        title: 'Watches, Leather & Grooming',
        category: 'Watches',
        subtitle: 'Sapphire chronographs, bifolds & eau de parfum',
        image: MENS_IMAGES.watchesAccessories,
      },
    ],
    []
  );

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterMessage(null);
    if (!newsletterEmail.trim()) return;
    setSubmittingNewsletter(true);
    try {
      await api.subscribeNewsletter(newsletterEmail.trim());
      setNewsletterMessage({
        type: 'ok',
        text: 'Subscribed. Your email has been saved to Google Sheets.',
      });
      setNewsletterEmail('');
      showToast('success', 'Subscribed to MERIDIAN Menswear updates.');
    } catch (err) {
      if (err instanceof ApiError && err.notConfigured) {
        setNewsletterMessage({
          type: 'err',
          text: 'Connect your Google Apps Script Web App URL in Sheets Setup to save newsletter subscribers.',
        });
      } else {
        setNewsletterMessage({
          type: 'err',
          text: err instanceof Error ? err.message : 'Subscription failed.',
        });
      }
    } finally {
      setSubmittingNewsletter(false);
    }
  };

  return (
    <main className="bg-white">
      {/* 1. Hero Campaign Banner (Solo Male Model Editorial) */}
      <section className="relative bg-[#090d16] text-white overflow-hidden">
        <div className="max-w-[1440px] mx-auto grid lg:grid-cols-12 items-stretch min-h-[540px]">
          <div className="lg:col-span-5 px-6 sm:px-10 lg:px-14 py-14 lg:py-20 flex flex-col justify-center z-10">
            <p className="text-xs font-medium tracking-widest uppercase text-blue-300 mb-3">
              Autumn / Winter Menswear
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-white [text-wrap:balance]">
              Tailored Essentials for Modern Men
            </h1>
            <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-md">
              Architectural suiting, heavyweight Supima tees, Goodyear-welted boots, and sapphire chronographs engineered for daily durability.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'All' })}
                className="h-11 px-6 bg-[#1d4ed8] hover:bg-blue-600 text-white text-sm font-semibold rounded-md inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Shop Men&apos;s Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'Jackets' })}
                className="h-11 px-5 border border-slate-700 hover:border-slate-400 text-slate-100 text-sm font-medium rounded-md transition-colors whitespace-nowrap"
              >
                Explore Outerwear
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[340px] lg:min-h-full">
            <img
              src={MENS_IMAGES.heroEditorial}
              alt="Male fashion model wearing tailored navy wool blazer and charcoal trousers"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top lg:object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#090d16] via-[#090d16]/35 to-transparent lg:w-1/2"
            />
          </div>
        </div>

        {/* Full-Width Value Strip Below Hero Split */}
        <div className="border-t border-slate-800 bg-[#0b1120]">
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Complimentary Express Shipping Over $120</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Cash on Delivery &amp; 30-Day Tailored Exchanges</span>
            </div>
            <div className="flex items-center gap-2.5 sm:justify-end">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                {backendConfig.configured
                  ? 'Live Google Sheets Catalog Synced'
                  : 'Ready to Connect Google Sheets Backend'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category (4 Visual Spotlights + Complete 14-Category Directory) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#090d16]">
              Shop by Category
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Fourteen dedicated menswear departments across clothing, footwear, accessories, and grooming.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'All' })}
            className="text-sm font-semibold text-[#1e3a8a] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>Browse Full Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {categorySpotlights.map((spot) => (
            <button
              key={spot.title}
              type="button"
              onClick={() => navigate('shop', { category: spot.category })}
              className="group relative aspect-[4/3] rounded-md overflow-hidden border border-slate-200 text-left bg-slate-900"
            >
              <img
                src={spot.image}
                alt={spot.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                <div className="text-base font-semibold leading-snug">{spot.title}</div>
                <div className="text-xs text-slate-200 mt-0.5 line-clamp-1">{spot.subtitle}</div>
              </div>
            </button>
          ))}
        </div>

        {/* All 14 Men's Categories Quick Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {categories
            .filter((c) => c.status === 'Active')
            .map((cat) => (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => navigate('shop', { category: cat.name })}
                className="px-3 py-2.5 rounded-md border border-slate-200 bg-slate-50/60 hover:bg-[#090d16] hover:text-white hover:border-[#090d16] text-left transition-colors"
              >
                <div className="text-xs font-semibold truncate">{cat.name}</div>
              </button>
            ))}
        </div>
      </section>

      {/* 3. Trending, Best Sellers, New Arrivals & Featured Collections */}
      <section className="bg-slate-50 border-y border-slate-200 py-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#090d16]">
                Curated Menswear
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Switch between trending releases, customer favorites, and new seasonal drops.
              </p>
            </div>

            <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-md overflow-x-auto max-w-full">
              {(
                [
                  { id: 'trending', label: 'Trending Products' },
                  { id: 'bestseller', label: 'Best Sellers' },
                  { id: 'new', label: 'New Arrivals' },
                  { id: 'featured', label: 'Featured Collections' },
                ] as { id: ShowcaseTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-[#090d16] text-white'
                      : 'text-slate-600 hover:text-[#090d16]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {showcasedProducts.map((product) => (
              <ProductCard key={product.productId} product={product} />
            ))}
          </div>

          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'All' })}
              className="h-10 px-6 border border-slate-300 bg-white hover:border-[#090d16] text-sm font-semibold text-[#090d16] rounded-md transition-colors inline-flex items-center gap-2"
            >
              <span>View All {products.filter((p) => p.status === 'Active').length} Products</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. Special Offers Split Feature (Grooming & Footwear Reserve) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid lg:grid-cols-2 rounded-md overflow-hidden border border-slate-200 bg-[#0b1120] text-white items-stretch">
          <div className="p-8 sm:p-12 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-widest uppercase text-blue-300">
              Seasonal Member Privilege
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2 leading-tight [text-wrap:balance]">
              Save 15% on Tailored Grooming &amp; Leather Sets
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg">
              Pair our Vale Noir Grooming Reserve Kit with Italian leather accessories or suede boots. Enter code{' '}
              <span className="font-mono font-semibold text-white">MERIDIAN15</span> at checkout on orders over $100.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'Grooming Products' })}
                className="h-10 px-5 bg-white text-[#090d16] hover:bg-slate-100 text-sm font-semibold rounded-md transition-colors whitespace-nowrap"
              >
                Shop Grooming
              </button>
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'Shoes' })}
                className="h-10 px-5 border border-slate-700 hover:border-slate-400 text-white text-sm font-medium rounded-md transition-colors whitespace-nowrap"
              >
                Shop Footwear
              </button>
            </div>
          </div>
          <div className="min-h-[300px] lg:min-h-full">
            <img
              src={MENS_IMAGES.groomingCollection}
              alt="Vale Noir luxury men's grooming collection on slate stone"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 5. Verified Customer Reviews */}
      <section className="border-t border-slate-200 bg-slate-50/70 py-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#090d16]">
              Verified Client Reviews
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Feedback from customers across tailoring, footwear, timepieces, and grooming.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {reviews.slice(0, 4).map((rev) => (
              <div
                key={rev.reviewId}
                className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-500 mb-2">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <h3 className="text-sm font-semibold text-[#090d16]">{rev.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                </div>
                <div className="pt-3 border-t border-slate-100 text-xs">
                  <div className="font-semibold text-slate-900">{rev.customerName}</div>
                  <div className="text-slate-500 mt-0.5 truncate">
                    {rev.productName || 'Verified Purchase'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Newsletter Subscription */}
      <section className="bg-[#090d16] text-white py-14">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            Receive Early Release Access
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Seasonal lookbooks, restock alerts on Japanese selvedge denim, and private client privileges.
          </p>
          <form onSubmit={handleNewsletter} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              className="flex-1 h-11 px-4 rounded-md bg-slate-900 border border-slate-700 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={submittingNewsletter}
              className="h-11 px-6 bg-[#1d4ed8] hover:bg-blue-600 disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap"
            >
              {submittingNewsletter ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
          {newsletterMessage && (
            <p
              className={`mt-3 text-xs ${
                newsletterMessage.type === 'ok' ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {newsletterMessage.text}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
