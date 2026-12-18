import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Minus, Plus, ShieldCheck, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, ApiError } from '../services/api';

function useOrderTotals() {
  const { cartSubtotal, appliedCoupon, settings } = useStore();
  const discount = appliedCoupon ? Math.min(cartSubtotal, appliedCoupon.discountAmount) : 0;
  const freeThreshold = Number(settings.freeShippingThreshold || 120);
  const fee = Number(settings.standardShippingFee || 12);
  const deliveryCharge = cartSubtotal === 0 ? 0 : cartSubtotal - discount >= freeThreshold ? 0 : fee;
  const finalTotal = Math.max(0, Math.round((cartSubtotal - discount + deliveryCharge) * 100) / 100);
  return { subtotal: cartSubtotal, discount, deliveryCharge, finalTotal, freeThreshold };
}

export function CartPage() {
  const {
    cart,
    updateCartQty,
    removeFromCart,
    appliedCoupon,
    setAppliedCoupon,
    navigate,
    showToast,
  } = useStore();

  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const totals = useOrderTotals();

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      const res = await api.applyCoupon(couponInput.trim(), totals.subtotal);
      setAppliedCoupon({ code: res.code, discountAmount: res.discountAmount });
      showToast('success', `Coupon ${res.code} applied (-$${res.discountAmount.toFixed(2)}).`);
    } catch (err) {
      if (err instanceof ApiError && err.notConfigured) {
        setCouponError('Connect your Google Apps Script Web App URL in Sheets Setup to validate live coupons from Google Sheets.');
      } else {
        setCouponError(err instanceof Error ? err.message : 'Invalid coupon code.');
      }
    } finally {
      setApplyingCoupon(false);
    }
  };

  if (cart.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold text-[#090d16]">Your Shopping Bag is Empty</h1>
        <p className="mt-2 text-sm text-slate-600">
          Explore our tailored clothing, shoes, watches, and grooming essentials.
        </p>
        <button
          type="button"
          onClick={() => navigate('shop', { category: 'All' })}
          className="mt-6 h-11 px-6 bg-[#090d16] hover:bg-[#1e3a8a] text-white text-sm font-semibold rounded-md transition-colors"
        >
          Shop Men&apos;s Collection
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl font-bold text-[#090d16] mb-8">Shopping Bag</h1>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 border border-slate-200 rounded-md divide-y divide-slate-200 bg-white">
          {cart.map((item) => (
            <div
              key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
              className="p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center"
            >
              <img
                src={item.image}
                alt={item.name}
                referrerPolicy="no-referrer"
                className="w-24 h-24 object-cover rounded bg-slate-100 border border-slate-200 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="text-xs text-slate-500">{item.category}</div>
                <button
                  type="button"
                  onClick={() => navigate('product', { productId: item.productId })}
                  className="text-base font-semibold text-[#090d16] hover:text-[#1e3a8a] text-left"
                >
                  {item.name}
                </button>
                <div className="text-xs text-slate-600 mt-1">
                  Size: <span className="font-medium">{item.selectedSize}</span> · Color:{' '}
                  <span className="font-medium">{item.selectedColor}</span>
                </div>
              </div>

              <div className="flex items-center gap-4 self-end sm:self-center">
                <div className="inline-flex items-center border border-slate-300 rounded-md h-9">
                  <button
                    type="button"
                    onClick={() =>
                      updateCartQty(item.productId, item.selectedSize, item.selectedColor, item.quantity - 1)
                    }
                    aria-label="Decrease quantity"
                    className="w-8 h-full flex items-center justify-center hover:bg-slate-50"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-mono tabular-nums font-semibold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateCartQty(item.productId, item.selectedSize, item.selectedColor, item.quantity + 1)
                    }
                    aria-label="Increase quantity"
                    className="w-8 h-full flex items-center justify-center hover:bg-slate-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="w-20 text-right font-mono tabular-nums font-semibold text-[#090d16]">
                  ${(item.sellingPrice * item.quantity).toFixed(2)}
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId, item.selectedSize, item.selectedColor)}
                  aria-label="Remove item"
                  className="text-slate-400 hover:text-red-600 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 border border-slate-200 rounded-md p-6 bg-slate-50 space-y-5">
          <h2 className="font-display text-lg font-bold text-[#090d16]">Order Summary</h2>

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Discount Coupon</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="e.g. MERIDIAN15"
                  className="w-full h-10 pl-8 pr-3 bg-white border border-slate-300 rounded-md text-sm font-mono uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={applyingCoupon}
                className="h-10 px-4 bg-[#090d16] hover:bg-[#1e3a8a] text-white text-xs font-semibold rounded-md whitespace-nowrap"
              >
                {applyingCoupon ? 'Checking...' : 'Apply'}
              </button>
            </div>
            {couponError && <p className="text-xs text-red-600">{couponError}</p>}
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-emerald-700 font-medium pt-1">
                <span>Coupon {appliedCoupon.code} applied</span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput('');
                  }}
                  className="text-slate-500 hover:text-red-600 underline"
                >
                  Remove
                </button>
              </div>
            )}
          </form>

          <div className="border-t border-slate-200 pt-4 space-y-2.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">${totals.subtotal.toFixed(2)}</span>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon Savings</span>
                <span className="font-mono tabular-nums">-${totals.discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery Charges</span>
              <span className="font-mono tabular-nums">
                {totals.deliveryCharge === 0 ? 'Complimentary' : `$${totals.deliveryCharge.toFixed(2)}`}
              </span>
            </div>
            <div className="border-t border-slate-200 pt-3 flex justify-between text-base font-bold text-[#090d16]">
              <span>Total Payable</span>
              <span className="font-mono tabular-nums">${totals.finalTotal.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('checkout')}
            className="w-full h-11 bg-[#1d4ed8] hover:bg-blue-700 text-white text-sm font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </main>
  );
}

export function CheckoutPage() {
  const {
    cart,
    user,
    appliedCoupon,
    clearCart,
    setLastConfirmedOrder,
    navigate,
    settings,
    backendConfig,
    refreshBackendData,
    showToast,
  } = useStore();

  const totals = useOrderTotals();

  const defaultAddr = user?.addresses?.[0];
  const [customerName, setCustomerName] = useState(defaultAddr?.fullName || user?.name || '');
  const [mobile, setMobile] = useState(defaultAddr?.mobile || user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [address, setAddress] = useState(defaultAddr?.address || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [state, setState] = useState(defaultAddr?.state || '');
  const [pinCode, setPinCode] = useState(defaultAddr?.pinCode || '');
  const [paymentMethod, setPaymentMethod] = useState<'Cash on Delivery' | 'Online Payment'>('Cash on Delivery');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<{ message: string; notConfigured?: boolean } | null>(null);
  const idempotencyKey = useMemo(() => `ORD-REQ-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, []);

  const onlineGatewayReady = settings.onlinePaymentEnabled === 'true';

  if (cart.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#090d16]">No Items to Check Out</h1>
        <p className="mt-2 text-sm text-slate-600">Add items to your bag before placing an order.</p>
        <button
          type="button"
          onClick={() => navigate('shop', { category: 'All' })}
          className="mt-6 h-10 px-5 bg-[#090d16] text-white text-sm font-semibold rounded-md"
        >
          Return to Catalog
        </button>
      </main>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    if (!customerName.trim() || !mobile.trim() || !email.trim() || !address.trim() || !city.trim() || !state.trim() || !pinCode.trim()) {
      setSubmitError({ message: 'Please complete all shipping and contact fields.' });
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.createOrder({
        customerName: customerName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        address: address.trim(),
        state: state.trim(),
        city: city.trim(),
        pinCode: pinCode.trim(),
        paymentMethod,
        couponCode: appliedCoupon?.code || '',
        idempotencyKey,
        items: cart.map((item) => ({
          productId: item.productId,
          selectedSize: item.selectedSize,
          selectedColor: item.selectedColor,
          quantity: item.quantity,
        })),
      });

      const confirmedOrder = {
        ...result.order,
        items: result.items || [],
      };
      clearCart();
      setLastConfirmedOrder(confirmedOrder);
      await refreshBackendData();
      showToast('success', `Order ${confirmedOrder.orderId} saved to Google Sheets.`);
      navigate('order-confirmation');
    } catch (err) {
      if (err instanceof ApiError && err.notConfigured) {
        setSubmitError({
          notConfigured: true,
          message:
            'Google Apps Script Web App URL is not connected yet. Orders cannot be placed until your Google Sheets backend is linked.',
        });
      } else {
        setSubmitError({
          message: err instanceof Error ? err.message : 'Unable to submit order. Please try again.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#090d16]">Checkout</h1>
          <p className="text-sm text-slate-600 mt-1">
            Orders are verified, inventory-checked, and persisted directly in Google Sheets.
          </p>
        </div>
        {!backendConfig.configured && (
          <button
            type="button"
            onClick={() => navigate('setup')}
            className="h-9 px-4 bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold rounded-md hover:bg-amber-100 whitespace-nowrap"
          >
            Connect Google Sheets Backend to Enable Orders
          </button>
        )}
      </div>

      <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Saved Address Quick Fill */}
          {user && user.addresses && user.addresses.length > 0 && (
            <div className="border border-slate-200 rounded-md p-5 bg-slate-50">
              <div className="text-xs font-semibold text-slate-700 mb-3">Saved Delivery Addresses</div>
              <div className="grid sm:grid-cols-2 gap-3">
                {user.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setCustomerName(addr.fullName);
                      setMobile(addr.mobile);
                      setAddress(addr.address);
                      setCity(addr.city);
                      setState(addr.state);
                      setPinCode(addr.pinCode);
                    }}
                    className="p-3 bg-white border border-slate-200 hover:border-[#1e3a8a] rounded-md text-left text-xs space-y-1"
                  >
                    <div className="font-semibold text-[#090d16]">{addr.label}</div>
                    <div className="text-slate-600">{addr.address}, {addr.city}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Shipping Details */}
          <div className="border border-slate-200 rounded-md p-6 bg-white space-y-4">
            <h2 className="font-display text-lg font-bold text-[#090d16]">Delivery Details</h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+1 555 234 5678"
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address *</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Apartment, Suite, Building, Street"
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State / Province *</label>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PIN / Postal Code *</label>
                <input
                  type="text"
                  required
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="border border-slate-200 rounded-md p-6 bg-white space-y-3">
            <h2 className="font-display text-lg font-bold text-[#090d16]">Payment Method</h2>

            <label className="flex items-start gap-3 p-3.5 border border-slate-300 rounded-md cursor-pointer hover:border-[#1e3a8a]">
              <input
                type="radio"
                name="paymentMethod"
                checked={paymentMethod === 'Cash on Delivery'}
                onChange={() => setPaymentMethod('Cash on Delivery')}
                className="mt-1 accent-[#1e3a8a]"
              />
              <div>
                <div className="text-sm font-semibold text-[#090d16]">Cash on Delivery (COD)</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Pay in cash or mobile terminal upon delivery verification.
                </div>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3.5 border rounded-md ${
                onlineGatewayReady
                  ? 'border-slate-300 cursor-pointer hover:border-[#1e3a8a]'
                  : 'border-slate-200 bg-slate-50 opacity-70 cursor-not-allowed'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                disabled={!onlineGatewayReady}
                checked={paymentMethod === 'Online Payment'}
                onChange={() => setPaymentMethod('Online Payment')}
                className="mt-1 accent-[#1e3a8a]"
              />
              <div>
                <div className="text-sm font-semibold text-[#090d16]">Online Payment</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {onlineGatewayReady
                    ? 'Pay securely online via configured payment gateway.'
                    : 'Disabled — requires configuring a live payment gateway in Admin Website Settings.'}
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* Right: Summary & Place Order */}
        <aside className="lg:col-span-5 border border-slate-200 rounded-md p-6 bg-slate-50 space-y-5">
          <h2 className="font-display text-lg font-bold text-[#090d16]">Order Review</h2>

          <div className="divide-y divide-slate-200 max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
                className="py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[#090d16] truncate">{item.name}</div>
                  <div className="text-xs text-slate-500">
                    {item.selectedSize} · {item.selectedColor} × {item.quantity}
                  </div>
                </div>
                <div className="font-mono tabular-nums font-semibold text-[#090d16] shrink-0">
                  ${(item.sellingPrice * item.quantity).toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">${totals.subtotal.toFixed(2)}</span>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span className="font-mono tabular-nums">-${totals.discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery</span>
              <span className="font-mono tabular-nums">
                {totals.deliveryCharge === 0 ? 'Complimentary' : `$${totals.deliveryCharge.toFixed(2)}`}
              </span>
            </div>
            <div className="border-t border-slate-200 pt-3 flex justify-between text-base font-bold text-[#090d16]">
              <span>Payable Amount</span>
              <span className="font-mono tabular-nums">${totals.finalTotal.toFixed(2)}</span>
            </div>
          </div>

          {submitError && (
            <div className="p-3.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-800 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{submitError.message}</span>
              </div>
              {submitError.notConfigured && (
                <button
                  type="button"
                  onClick={() => navigate('setup')}
                  className="px-3 py-1.5 bg-[#090d16] text-white font-semibold rounded text-xs"
                >
                  Open Google Sheets Setup Guide
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 bg-[#090d16] hover:bg-[#1e3a8a] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors"
          >
            {submitting ? 'Confirming Order in Google Sheets...' : `Place Order · $${totals.finalTotal.toFixed(2)}`}
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500 justify-center">
            <ShieldCheck className="w-4 h-4 text-[#1e3a8a]" />
            <span>Stock is verified atomically before order creation</span>
          </div>
        </aside>
      </form>
    </main>
  );
}

export function OrderConfirmationPage() {
  const { lastConfirmedOrder, navigate } = useStore();

  if (!lastConfirmedOrder) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#090d16]">No Recent Order Found</h1>
        <button
          type="button"
          onClick={() => navigate('track-order')}
          className="mt-5 h-10 px-5 bg-[#090d16] text-white text-sm font-semibold rounded-md"
        >
          Track an Existing Order
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="border border-slate-200 rounded-md p-8 bg-white space-y-6">
        <div className="flex items-start gap-4 pb-6 border-b border-slate-200">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Order Confirmed in Google Sheets
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#090d16] mt-1">
              Thank you, {lastConfirmedOrder.customerName}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Order <span className="font-mono font-semibold text-[#090d16]">{lastConfirmedOrder.orderId}</span> · Status:{' '}
              <span className="font-semibold text-[#1e3a8a]">{lastConfirmedOrder.orderStatus}</span>
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 text-sm">
          <div>
            <div className="text-xs font-semibold uppercase text-slate-500 mb-1">Delivery Address</div>
            <div className="text-slate-900 font-medium">{lastConfirmedOrder.customerName}</div>
            <div className="text-slate-600">{lastConfirmedOrder.address}</div>
            <div className="text-slate-600">
              {lastConfirmedOrder.city}, {lastConfirmedOrder.state} {lastConfirmedOrder.pinCode}
            </div>
            <div className="text-slate-600 mt-1">{lastConfirmedOrder.mobile}</div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase text-slate-500 mb-1">Payment Summary</div>
            <div className="text-slate-700">Method: {lastConfirmedOrder.paymentMethod}</div>
            <div className="text-slate-700">Subtotal: ${Number(lastConfirmedOrder.subtotal).toFixed(2)}</div>
            {Number(lastConfirmedOrder.discount) > 0 && (
              <div className="text-emerald-700">
                Discount: -${Number(lastConfirmedOrder.discount).toFixed(2)}
              </div>
            )}
            <div className="text-slate-700">
              Delivery: ${Number(lastConfirmedOrder.deliveryCharge).toFixed(2)}
            </div>
            <div className="text-base font-bold font-mono text-[#090d16] mt-1">
              Total: ${Number(lastConfirmedOrder.totalAmount).toFixed(2)}
            </div>
          </div>
        </div>

        {lastConfirmedOrder.items && lastConfirmedOrder.items.length > 0 && (
          <div className="border-t border-slate-200 pt-5">
            <h2 className="text-sm font-semibold text-[#090d16] mb-3">Items Ordered</h2>
            <div className="divide-y divide-slate-100">
              {lastConfirmedOrder.items.map((it, idx) => (
                <div key={idx} className="py-2.5 flex justify-between text-sm">
                  <span>
                    {it.productName} ({it.selectedSize}, {it.selectedColor}) × {it.quantity}
                  </span>
                  <span className="font-mono tabular-nums font-medium">
                    ${Number(it.lineTotal).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('track-order')}
            className="h-10 px-5 bg-[#090d16] hover:bg-[#1e3a8a] text-white text-sm font-semibold rounded-md transition-colors"
          >
            Track Order Status
          </button>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'All' })}
            className="h-10 px-5 border border-slate-300 hover:border-[#090d16] text-sm font-semibold rounded-md transition-colors"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </main>
  );
}
