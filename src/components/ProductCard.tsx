import React, { useState } from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { resolveProductImage } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/ecommerce';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, addToCart, wishlist, toggleWishlist } = useStore();
  const [imgError, setImgError] = useState(false);

  const isWishlisted = wishlist.includes(product.productId);
  const imageSrc = resolveProductImage(product);
  const defaultSize = product.availableSizes[0] || 'Standard';
  const defaultColor = product.availableColors[0] || 'Default';

  return (
    <article className="group flex flex-col bg-white border border-slate-200 rounded-md overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Product Media */}
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        <button
          type="button"
          onClick={() => navigate('product', { productId: product.productId })}
          className="w-full h-full block text-left"
          aria-label={`View ${product.name}`}
        >
          {!imgError ? (
            <img
              src={imageSrc}
              alt={product.name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 text-slate-200 p-4 text-center">
              <span className="text-xs tracking-wider uppercase text-slate-400">{product.category}</span>
              <span className="text-sm font-medium mt-1">{product.name}</span>
            </div>
          )}
        </button>

        {/* Wishlist Action */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.productId)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
            isWishlisted
              ? 'bg-[#090d16] text-white'
              : 'bg-white/90 text-slate-700 hover:bg-white hover:text-[#1e3a8a]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Product Body */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div className="space-y-1.5">
          {/* Clean Unboxed Metadata */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="truncate">{product.category}</span>
            <span className="shrink-0 font-mono tabular-nums">
              {product.stockQuantity > 0
                ? product.discountPercentage > 0
                  ? `${product.discountPercentage}% Off`
                  : 'In Stock'
                : 'Sold Out'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate('product', { productId: product.productId })}
            className="text-left block w-full"
          >
            <h3 className="text-[15px] font-semibold text-[#090d16] leading-snug line-clamp-1 group-hover:text-[#1e3a8a] transition-colors">
              {product.name}
            </h3>
          </button>

          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 shrink-0" />
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {product.rating.toFixed(1)}
            </span>
            <span className="text-slate-400">·</span>
            <span className="font-mono tabular-nums text-slate-500">
              {product.reviewCount} reviews
            </span>
          </div>
        </div>

        {/* Price & Action */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold font-mono tabular-nums text-[#090d16]">
              ${product.sellingPrice}
            </span>
            {product.originalPrice > product.sellingPrice && (
              <span className="text-xs font-mono tabular-nums text-slate-400 line-through">
                ${product.originalPrice}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={product.stockQuantity <= 0}
            onClick={() => addToCart(product, defaultSize, defaultColor, 1, true)}
            className="h-9 px-3 flex items-center gap-1.5 text-xs font-semibold text-white bg-[#090d16] hover:bg-[#1e3a8a] disabled:bg-slate-300 rounded transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{product.stockQuantity > 0 ? 'Add' : 'Sold Out'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
