import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import { resolveProductImage } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { api, ApiError } from '../services/api';
import { Review } from '../types/ecommerce';
import { ProductCard } from './ProductCard';

export function ProductDetailPage() {
  const {
    products,
    selectedProductId,
    navigate,
    addToCart,
    wishlist,
    toggleWishlist,
    reviews: globalReviews,
    user,
    backendConfig,
    showToast,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.productId === selectedProductId) || products[0],
    [products, selectedProductId]
  );

  const galleryImages = useMemo(() => {
    const primary = resolveProductImage(product);
    const list = product.images && product.images.length > 0 ? product.images : [primary];
    return Array.from(new Set([primary, ...list])).filter(Boolean);
  }, [product]);

  const [activeImage, setActiveImage] = useState<string>(galleryImages[0]);
  const [selectedSize, setSelectedSize] = useState<string>(product.availableSizes[0] || 'M');
  const [selectedColor, setSelectedColor] = useState<string>(product.availableColors[0] || 'Default');
  const [quantity, setQuantity] = useState<number>(1);

  const [productReviews, setProductReviews] = useState<Review[]>([]);
  const [reviewName, setReviewName] = useState(user?.name || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setActiveImage(galleryImages[0]);
    setSelectedSize(product.availableSizes[0] || 'Standard');
    setSelectedColor(product.availableColors[0] || 'Default');
    setQuantity(1);
  }, [product, galleryImages]);

  useEffect(() => {
    const localMatching = globalReviews.filter((r) => r.productId === product.productId);
    setProductReviews(localMatching);
    if (backendConfig.configured) {
      api
        .getReviews(product.productId)
        .then((remote) => {
          if (remote && remote.length > 0) setProductReviews(remote);
        })
        .catch(() => {});
    }
  }, [product.productId, globalReviews, backendConfig.configured]);

  const relatedProducts = useMemo(() => {
    const sameCategory = products.filter(
      (p) => p.productId !== product.productId && p.category === product.category && p.status === 'Active'
    );
    const others = products.filter(
      (p) => p.productId !== product.productId && p.category !== product.category && p.status === 'Active'
    );
    return [...sameCategory, ...others].slice(0, 4);
  }, [products, product]);

  const isWishlisted = wishlist.includes(product.productId);

  const handleBuyNow = () => {
    addToCart(product, selectedSize, selectedColor, quantity, false);
    navigate('checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      const created = await api.addReview({
        productId: product.productId,
        customerName: reviewName.trim(),
        rating: reviewRating,
        title: reviewTitle.trim() || 'Client Review',
        comment: reviewComment.trim(),
      });
      setProductReviews((prev) => [created, ...prev]);
      setReviewTitle('');
      setReviewComment('');
      showToast('success', 'Thank you. Your review has been published.');
    } catch (err) {
      if (err instanceof ApiError && err.notConfigured) {
        showToast('error', 'Connect your Google Apps Script Web App URL in Sheets Setup to publish reviews.');
      } else {
        showToast('error', err instanceof Error ? err.message : 'Unable to submit review.');
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-500 mb-6">
        <button
          type="button"
          onClick={() => navigate('shop', { category: 'All' })}
          className="inline-flex items-center gap-1 hover:text-[#090d16] font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Catalog</span>
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => navigate('shop', { category: product.category })}
          className="hover:text-[#090d16]"
        >
          {product.category}
        </button>
        <span>/</span>
        <span className="text-slate-900 font-medium truncate">{product.name}</span>
      </div>

      {/* Contiguous Purchase Module */}
      <div className="grid lg:grid-cols-12 gap-10 items-start">
        {/* Left: Sticky Gallery */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-28">
          <div className="aspect-[4/3] bg-slate-100 border border-slate-200 rounded-md overflow-hidden">
            <img
              src={activeImage}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          {galleryImages.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto">
              {galleryImages.map((imgUrl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`w-24 aspect-[4/3] rounded-md overflow-hidden border-2 transition-colors shrink-0 ${
                    activeImage === imgUrl ? 'border-[#1e3a8a]' : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt={`${product.name} view ${i + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Sticky Purchase Details */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 border-b border-slate-200 pb-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{product.category}</span>
              <span className="font-mono">{product.productId}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#090d16] leading-tight">
              {product.name}
            </h1>
            <div className="flex items-center gap-2 text-sm">
              <div className="flex items-center gap-1 text-amber-500">
                <Star className="w-4 h-4 fill-current" />
                <span className="font-mono tabular-nums font-semibold text-slate-900">{product.rating.toFixed(1)}</span>
              </div>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600 font-mono tabular-nums">{product.reviewCount} verified reviews</span>
              <span className="text-slate-300">·</span>
              <span className={product.stockQuantity > 0 ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'}>
                {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Out of Stock'}
              </span>
            </div>

            <div className="pt-3 flex items-baseline gap-3">
              <span className="text-3xl font-bold font-mono tabular-nums text-[#090d16]">
                ${product.sellingPrice}
              </span>
              {product.originalPrice > product.sellingPrice && (
                <>
                  <span className="text-base font-mono tabular-nums text-slate-400 line-through">
                    ${product.originalPrice}
                  </span>
                  <span className="text-xs font-semibold text-[#1e3a8a]">
                    Save {product.discountPercentage}%
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{product.description}</p>

          {/* Size Selector */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2">
              <span>Select Size</span>
              <span className="text-slate-500 font-normal">Selected: {selectedSize}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.availableSizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`min-w-[48px] h-10 px-3 text-sm font-medium rounded-md border transition-colors ${
                    selectedSize === sz
                      ? 'bg-[#090d16] text-white border-[#090d16]'
                      : 'bg-white text-slate-800 border-slate-300 hover:border-[#090d16]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Color Selector */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 mb-2">
              <span>Colorway</span>
              <span className="text-slate-500 font-normal">{selectedColor}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.availableColors.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setSelectedColor(col)}
                  className={`h-9 px-3.5 text-xs font-medium rounded-md border inline-flex items-center gap-1.5 transition-colors ${
                    selectedColor === col
                      ? 'bg-[#090d16] text-white border-[#090d16]'
                      : 'bg-white text-slate-800 border-slate-300 hover:border-[#090d16]'
                  }`}
                >
                  {selectedColor === col && <Check className="w-3.5 h-3.5" />}
                  <span>{col}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-slate-300 rounded-md h-11">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-full flex items-center justify-center text-slate-700 hover:bg-slate-50"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-mono tabular-nums font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stockQuantity || 10, q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-full flex items-center justify-center text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stockQuantity <= 0}
                onClick={() => addToCart(product, selectedSize, selectedColor, quantity, true)}
                className="flex-1 h-11 px-5 bg-[#090d16] hover:bg-[#1e3a8a] disabled:bg-slate-300 text-white text-sm font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{product.stockQuantity > 0 ? 'Add to Bag' : 'Out of Stock'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.productId)}
                aria-label="Toggle wishlist"
                className={`w-11 h-11 border rounded-md flex items-center justify-center transition-colors ${
                  isWishlisted
                    ? 'bg-[#090d16] text-white border-[#090d16]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-[#090d16]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stockQuantity <= 0}
              onClick={handleBuyNow}
              className="w-full h-11 bg-[#1d4ed8] hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-semibold rounded-md transition-colors"
            >
              Buy Now — Express Checkout
            </button>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#1e3a8a] shrink-0" />
              <span>Free express shipping on orders over $120. Cash on Delivery available.</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1e3a8a] shrink-0" />
              <span>30-day complimentary size exchange &amp; quality guarantee.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews & Write a Review */}
      <section className="mt-16 pt-12 border-t border-slate-200 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#090d16]">
            Customer Reviews ({productReviews.length})
          </h2>
          {productReviews.length > 0 ? (
            <div className="space-y-4">
              {productReviews.map((rev) => (
                <div key={rev.reviewId} className="border border-slate-200 rounded-md p-5 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <span className="text-xs text-slate-400 font-mono">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#090d16] mt-2">{rev.title}</h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">{rev.comment}</p>
                  <div className="mt-3 text-xs font-medium text-slate-700">
                    {rev.customerName} {rev.verifiedPurchase ? '· Verified Client' : ''}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 py-4">
              No reviews yet for this piece. Share your fit and craftsmanship impression below.
            </p>
          )}
        </div>

        <div className="lg:col-span-5">
          <form onSubmit={handleReviewSubmit} className="border border-slate-200 rounded-md p-6 bg-slate-50 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#090d16]">Write a Review</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name</label>
              <input
                type="text"
                required
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder="e.g. Daniel Mercer"
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Rating</label>
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-md text-sm"
              >
                <option value={5}>5 Stars — Exceptional</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Satisfactory</option>
                <option value={2}>2 Stars — Below Expectations</option>
                <option value={1}>1 Star — Poor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Headline</label>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Summary of fit or material"
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Review</label>
              <textarea
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share details on sizing, comfort, and construction..."
                className="w-full p-3 bg-white border border-slate-200 rounded-md text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full h-10 bg-[#090d16] hover:bg-[#1e3a8a] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      <section className="mt-16 pt-12 border-t border-slate-200">
        <h2 className="font-display text-2xl font-bold text-[#090d16] mb-6">
          Complete the Wardrobe
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {relatedProducts.map((rel) => (
            <ProductCard key={rel.productId} product={rel} />
          ))}
        </div>
      </section>
    </main>
  );
}
