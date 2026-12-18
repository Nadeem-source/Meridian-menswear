import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function CartDrawer() {
  const {
    cart,
    cartSubtotal,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    navigate,
    settings,
  } = useStore();

  if (!isCartDrawerOpen) return null;

  const freeThreshold = Number(settings.freeShippingThreshold || 120);
  const remainingForFree = Math.max(0, freeThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={() => setIsCartDrawerOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-slate-200">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#090d16]" />
            <h2 className="font-display text-lg font-bold text-[#090d16]">Shopping Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="p-1.5 text-slate-500 hover:text-[#090d16] rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-700">
            {remainingForFree > 0 ? (
              <span>
                Add <span className="font-mono font-semibold text-[#1e3a8a]">${remainingForFree.toFixed(2)}</span> more for complimentary express shipping.
              </span>
            ) : (
              <span className="text-emerald-700 font-medium">
                Your order qualifies for complimentary express shipping.
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-slate-100">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-10 h-10 text-slate-300 mb-3" />
              <p className="text-base font-semibold text-[#090d16]">Your shopping bag is empty</p>
              <p className="text-sm text-slate-500 mt-1 max-w-xs">
                Explore our tailored suits, selvedge denim, footwear, and accessories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartDrawerOpen(false);
                  navigate('shop', { category: 'All' });
                }}
                className="mt-5 h-10 px-5 bg-[#090d16] text-white text-sm font-semibold rounded-md hover:bg-[#1e3a8a] transition-colors"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
                className="py-4 flex gap-4"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 object-cover rounded bg-slate-100 border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#090d16] truncate">{item.name}</h3>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.selectedSize, item.selectedColor)}
                      aria-label={`Remove ${item.name}`}
                      className="text-slate-400 hover:text-red-600 p-0.5 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Size {item.selectedSize} · {item.selectedColor}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-slate-200 rounded h-8">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.selectedSize, item.selectedColor, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="w-7 h-full flex items-center justify-center text-slate-600 hover:bg-slate-50"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-mono tabular-nums font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.selectedSize, item.selectedColor, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="w-7 h-full flex items-center justify-center text-slate-600 hover:bg-slate-50"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="text-sm font-semibold font-mono tabular-nums text-[#090d16]">
                      ${(item.sellingPrice * item.quantity).toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-slate-200 p-6 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="text-base font-bold font-mono tabular-nums text-[#090d16]">
                ${cartSubtotal.toFixed(2)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsCartDrawerOpen(false);
                  navigate('cart');
                }}
                className="h-10 border border-slate-300 bg-white hover:border-[#090d16] text-[#090d16] text-sm font-semibold rounded-md transition-colors"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCartDrawerOpen(false);
                  navigate('checkout');
                }}
                className="h-10 bg-[#1d4ed8] hover:bg-blue-700 text-white text-sm font-semibold rounded-md transition-colors"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
