import React, { useState } from 'react';
import { Check, ChevronDown, MessageCircle, PackageCheck, Search, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, ApiError } from '../services/api';
import { Order, OrderStatus } from '../types/ecommerce';

const TRACKING_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export function TrackOrderPage() {
  const { navigate } = useStore();
  const [orderId, setOrderId] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ text: string; notConfigured?: boolean } | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);
    try {
      const res = await api.trackOrder(orderId.trim(), contact.trim());
      setOrder(res);
    } catch (err) {
      if (err instanceof ApiError && err.notConfigured) {
        setError({
          notConfigured: true,
          text: 'Connect your Google Apps Script Web App URL in Sheets Setup to look up live orders.',
        });
      } else {
        setError({ text: err instanceof Error ? err.message : 'Order not found.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const currentStepIdx = order ? TRACKING_STEPS.indexOf(order.orderStatus) : -1;

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-[#090d16]">Track Your Order</h1>
        <p className="text-sm text-slate-600 mt-1">
          Enter your Order ID and the email address or mobile number used at checkout.
        </p>
      </div>

      <form onSubmit={handleTrack} className="border border-slate-200 rounded-md p-6 bg-white grid sm:grid-cols-12 gap-4 items-end">
        <div className="sm:col-span-4">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Order ID</label>
          <input
            type="text"
            required
            value={orderId}
            onChange={(e) => setOrderId(e.target.value.toUpperCase())}
            placeholder="e.g. ORD-482910"
            className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono uppercase"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email or Mobile Number</label>
          <input
            type="text"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="you@example.com or +1555..."
            className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 bg-[#090d16] hover:bg-[#1e3a8a] text-white text-sm font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Searching...' : 'Track'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-4 p-4 rounded-md bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-4">
          <span>{error.text}</span>
          {error.notConfigured && (
            <button
              type="button"
              onClick={() => navigate('setup')}
              className="px-3 py-1.5 bg-[#090d16] text-white rounded font-semibold shrink-0"
            >
              Open Setup
            </button>
          )}
        </div>
      )}

      {order && (
        <div className="mt-8 border border-slate-200 rounded-md p-6 bg-white space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <PackageCheck className="w-6 h-6 text-[#1e3a8a]" />
              <div>
                <div className="font-mono font-bold text-lg text-[#090d16]">{order.orderId}</div>
                <div className="text-xs text-slate-500">
                  Placed on {new Date(order.createdAt).toLocaleString()} · {order.city}, {order.state}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-semibold text-[#1e3a8a]">{order.orderStatus}</div>
              <div className="text-sm font-mono font-bold text-[#090d16]">
                ${Number(order.totalAmount).toFixed(2)} ({order.paymentMethod})
              </div>
            </div>
          </div>

          {order.orderStatus === 'Cancelled' ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-800 font-medium">
              This order was cancelled. Contact client support if you require assistance.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              {TRACKING_STEPS.map((step, idx) => {
                const done = idx <= currentStepIdx;
                return (
                  <div
                    key={step}
                    className={`p-3 rounded-md border text-xs ${
                      done
                        ? 'bg-[#090d16] text-white border-[#090d16]'
                        : 'bg-slate-50 text-slate-500 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono">0{idx + 1}</span>
                      {done && <Check className="w-3.5 h-3.5 text-blue-400" />}
                    </div>
                    <div className="font-semibold">{step}</div>
                  </div>
                );
              })}
            </div>
          )}

          {order.items && order.items.length > 0 && (
            <div className="border-t border-slate-200 pt-4">
              <h2 className="text-sm font-semibold text-[#090d16] mb-2">Package Contents</h2>
              <div className="divide-y divide-slate-100 text-sm">
                {order.items.map((it, idx) => (
                  <div key={idx} className="py-2 flex justify-between">
                    <span>
                      {it.productName} ({it.selectedSize} · {it.selectedColor}) × {it.quantity}
                    </span>
                    <span className="font-mono tabular-nums font-medium">
                      ${Number(it.lineTotal).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}

const FAQS = [
  {
    q: 'How long does express shipping take?',
    a: 'Orders placed before 2:00 PM ship the same business day. Standard express delivery arrives within 2–4 business days nationwide, with complimentary shipping on orders over $120.',
  },
  {
    q: 'Can I pay via Cash on Delivery (COD)?',
    a: 'Yes. Cash on Delivery is available across all serviceable PIN codes. You can pay in cash or via mobile terminal when your courier arrives.',
  },
  {
    q: 'What is your size exchange and return policy?',
    a: 'Unworn garments with original tags can be exchanged for a different size or returned within 30 days of delivery at no additional shipping cost.',
  },
  {
    q: 'How do I track an order placed as a guest?',
    a: 'Use the Track Order page with your Order ID (e.g., ORD-482910) and the email address or phone number entered during checkout.',
  },
];

export function SupportPage() {
  const { settings, showToast, navigate } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Sizing & Product Enquiry');
  const [orderId, setOrderId] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<{ text: string; notConfigured?: boolean } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const cleanWhatsapp = settings.whatsappNumber.replace(/[^\d]/g, '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedMsg(null);
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const saved = await api.submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject,
        orderId: orderId.trim(),
        message: message.trim(),
      });
      setSubmittedMsg(`Enquiry ${saved.messageId} logged in Google Sheets. Our concierge will reply shortly.`);
      setName('');
      setEmail('');
      setPhone('');
      setOrderId('');
      setMessage('');
      showToast('success', 'Support enquiry submitted.');
    } catch (err) {
      if (err instanceof ApiError && err.notConfigured) {
        setErrorMsg({
          notConfigured: true,
          text: 'Connect your Google Apps Script Web App URL in Sheets Setup to save support enquiries to Google Sheets.',
        });
      } else {
        setErrorMsg({ text: err instanceof Error ? err.message : 'Unable to send message.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display text-3xl font-bold text-[#090d16]">Client Concierge &amp; Support</h1>
        <p className="text-sm text-slate-600 mt-2">
          Questions on tailoring fit, order status, or bulk menswear orders? Reach our team directly or message via WhatsApp.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-10 items-start">
        {/* Enquiry Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-6 border border-slate-200 rounded-md p-6 sm:p-8 bg-white space-y-4">
          <h2 className="font-display text-xl font-bold text-[#090d16]">Send an Enquiry</h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone (Optional)</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Order ID (Optional)</label>
              <input
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value.toUpperCase())}
                placeholder="ORD-..."
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Topic</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm bg-white"
            >
              <option>Sizing &amp; Product Enquiry</option>
              <option>Order Status &amp; Delivery</option>
              <option>Returns &amp; Exchanges</option>
              <option>Corporate &amp; Bespoke Orders</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message *</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can our menswear team assist you?"
              className="w-full p-3 border border-slate-300 rounded-md text-sm"
            />
          </div>

          {submittedMsg && (
            <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {submittedMsg}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-800 space-y-2">
              <div>{errorMsg.text}</div>
              {errorMsg.notConfigured && (
                <button
                  type="button"
                  onClick={() => navigate('setup')}
                  className="px-3 py-1 bg-[#090d16] text-white font-semibold rounded"
                >
                  Open Sheets Setup
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 bg-[#090d16] hover:bg-[#1e3a8a] disabled:opacity-60 text-white text-sm font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Sending...' : 'Submit Enquiry'}</span>
          </button>
        </form>

        {/* Right: WhatsApp & FAQ */}
        <div className="lg:col-span-6 space-y-6">
          <div className="border border-slate-200 rounded-md p-6 bg-[#0b1120] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold">Direct WhatsApp Styling Desk</h2>
              <p className="text-xs text-slate-300 mt-1">
                Instant sizing guidance and live delivery updates via WhatsApp ({settings.whatsappNumber}).
              </p>
            </div>
            <a
              href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
                'Hello MERIDIAN Menswear Concierge, I have a question regarding an item or order.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          <div className="border border-slate-200 rounded-md bg-white divide-y divide-slate-200">
            <div className="p-5">
              <h2 className="font-display text-lg font-bold text-[#090d16]">Frequently Asked Questions</h2>
            </div>
            {FAQS.map((faq, idx) => (
              <div key={idx} className="p-5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left text-sm font-semibold text-[#090d16]"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      openFaq === idx ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{faq.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
