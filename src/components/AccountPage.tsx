import React, { useEffect, useState } from 'react';
import { AlertCircle, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api, ApiError } from '../services/api';
import { Address, Order } from '../types/ecommerce';
import { ProductCard } from './ProductCard';

type AuthMode = 'login' | 'register' | 'forgot';
type AccountTab = 'profile' | 'orders' | 'addresses' | 'wishlist';

export function AccountPage() {
  const {
    user,
    setUser,
    login,
    register,
    logout,
    products,
    wishlist,
    backendConfig,
    navigate,
    showToast,
  } = useStore();

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [accountTab, setAccountTab] = useState<AccountTab>('profile');

  // Auth form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetRequested, setResetRequested] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<{ text: string; notConfigured?: boolean } | null>(null);

  // Account data states
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address state
  const [newLabel, setNewLabel] = useState('Home');
  const [newFullName, setNewFullName] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newState, setNewState] = useState('');
  const [newPin, setNewPin] = useState('');

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfilePhone(user.phone);
      setLoadingOrders(true);
      api
        .getOrders()
        .then(setOrders)
        .catch(() => {})
        .finally(() => setLoadingOrders(false));
    }
  }, [user]);

  const wishlistProducts = products.filter((p) => wishlist.includes(p.productId));

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        const loggedIn = await login(email, password);
        showToast('success', `Welcome back, ${loggedIn.name}.`);
      } else if (authMode === 'register') {
        const created = await register(name, email, phone, password);
        showToast('success', `Account created for ${created.name}.`);
      } else if (authMode === 'forgot') {
        if (!resetRequested) {
          const res = await api.forgotPassword(email);
          setResetRequested(true);
          showToast('info', res.message);
        } else {
          const res = await api.resetPassword({ email, code: resetCode, newPassword: password });
          showToast('success', res.message);
          setAuthMode('login');
          setResetRequested(false);
          setPassword('');
        }
      }
    } catch (err) {
      if (err instanceof ApiError && err.notConfigured) {
        setAuthError({
          notConfigured: true,
          text: 'Google Apps Script backend is not connected yet. Connect it in Sheets Setup to register or sign in.',
        });
      } else {
        setAuthError({ text: err instanceof Error ? err.message : 'Authentication failed.' });
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      const updated = await api.updateUserProfile({ name: profileName, phone: profilePhone });
      setUser(updated);
      showToast('success', 'Profile saved to Google Sheets.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const nextAddr: Address = {
      id: `ADDR-${Date.now()}`,
      label: newLabel,
      fullName: newFullName,
      mobile: newMobile,
      address: newAddress,
      city: newCity,
      state: newState,
      pinCode: newPin,
    };
    const nextList = [...(user.addresses || []), nextAddr];
    try {
      const updated = await api.updateUserProfile({ addresses: nextList });
      setUser(updated);
      setNewFullName('');
      setNewMobile('');
      setNewAddress('');
      setNewCity('');
      setNewState('');
      setNewPin('');
      showToast('success', 'Delivery address saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not save address.');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!user) return;
    const nextList = (user.addresses || []).filter((a) => a.id !== id);
    try {
      const updated = await api.updateUserProfile({ addresses: nextList });
      setUser(updated);
      showToast('info', 'Address removed.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to remove address.');
    }
  };

  if (!user) {
    return (
      <main className="max-w-md mx-auto px-4 py-12">
        <div className="border border-slate-200 rounded-md p-6 sm:p-8 bg-white space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#090d16]">
              {authMode === 'login'
                ? 'Sign In to MERIDIAN'
                : authMode === 'register'
                ? 'Create Client Account'
                : 'Reset Password'}
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              {backendConfig.configured
                ? 'Secured with salted SHA-256 credentials in Google Sheets.'
                : 'Connect your Google Apps Script URL in Sheets Setup to enable live sign-in.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
              className={`py-1.5 rounded transition-colors ${
                authMode === 'login' ? 'bg-white text-[#090d16] shadow-xs' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
              className={`py-1.5 rounded transition-colors ${
                authMode === 'register' ? 'bg-white text-[#090d16] shadow-xs' : 'text-slate-600'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('forgot');
                setAuthError(null);
              }}
              className={`py-1.5 rounded transition-colors ${
                authMode === 'forgot' ? 'bg-white text-[#090d16] shadow-xs' : 'text-slate-600'
              }`}
            >
              Reset
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>

            {authMode === 'forgot' && resetRequested && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">6-Digit Verification Code</label>
                <input
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                />
              </div>
            )}

            {(authMode !== 'forgot' || resetRequested) && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {authMode === 'forgot' ? 'New Password' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>
            )}

            {authError && (
              <div className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-800 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{authError.text}</span>
                </div>
                {authError.notConfigured && (
                  <button
                    type="button"
                    onClick={() => navigate('setup')}
                    className="px-3 py-1 bg-[#090d16] text-white rounded text-xs font-semibold"
                  >
                    Go to Sheets Setup
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-10 bg-[#090d16] hover:bg-[#1e3a8a] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors"
            >
              {authLoading
                ? 'Processing...'
                : authMode === 'login'
                ? 'Sign In'
                : authMode === 'register'
                ? 'Create Account'
                : resetRequested
                ? 'Update Password'
                : 'Send Reset Code'}
            </button>
          </form>
        </div>

        {wishlistProducts.length > 0 && (
          <div className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="font-display text-lg font-bold text-[#090d16] mb-3">
              Saved Wishlist ({wishlistProducts.length})
            </h2>
            <div className="space-y-2">
              {wishlistProducts.map((p) => (
                <button
                  key={p.productId}
                  type="button"
                  onClick={() => navigate('product', { productId: p.productId })}
                  className="w-full p-3 border border-slate-200 rounded-md flex items-center justify-between text-left hover:border-[#1e3a8a]"
                >
                  <span className="text-sm font-medium text-[#090d16] truncate">{p.name}</span>
                  <span className="text-sm font-mono font-semibold text-[#1e3a8a]">${p.sellingPrice}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#090d16]">Welcome, {user.name}</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {user.email} · {user.role === 'admin' ? 'Administrator Account' : 'Client Member'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="h-9 px-4 bg-[#1e3a8a] text-white text-xs font-semibold rounded-md"
            >
              Open Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="h-9 px-4 border border-slate-300 hover:border-[#090d16] text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mt-6 mb-8">
        {(
          [
            { id: 'profile', label: 'Profile Settings', icon: User },
            { id: 'orders', label: `Order History (${orders.length})`, icon: Package },
            { id: 'addresses', label: `Addresses (${user.addresses?.length || 0})`, icon: MapPin },
            { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Plus },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setAccountTab(t.id)}
              className={`h-9 px-4 rounded-md text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                accountTab === t.id
                  ? 'bg-[#090d16] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {accountTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="max-w-lg border border-slate-200 rounded-md p-6 bg-white space-y-4">
          <h2 className="font-display text-lg font-bold text-[#090d16]">Profile Information</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full h-10 px-3 border border-slate-200 bg-slate-50 rounded-md text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
            <input
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="h-10 px-5 bg-[#090d16] hover:bg-[#1e3a8a] text-white text-sm font-semibold rounded-md"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {accountTab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <p className="text-sm text-slate-500">Loading your order history from Google Sheets...</p>
          ) : orders.length === 0 ? (
            <div className="border border-slate-200 rounded-md p-8 text-center bg-slate-50">
              <p className="text-sm text-slate-600">You have not placed any orders yet.</p>
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.orderId} className="border border-slate-200 rounded-md p-5 bg-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <span className="font-mono font-bold text-[#090d16]">{ord.orderId}</span>
                    <span className="text-xs text-slate-500 ml-3">
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="font-semibold text-[#1e3a8a]">{ord.orderStatus}</span>
                    <span className="font-mono tabular-nums font-bold">${Number(ord.totalAmount).toFixed(2)}</span>
                  </div>
                </div>
                <div className="text-xs text-slate-600">
                  Ship to: {ord.address}, {ord.city}, {ord.state} {ord.pinCode} · {ord.paymentMethod}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {accountTab === 'addresses' && (
        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#090d16]">Saved Addresses</h2>
            {(user.addresses || []).length === 0 ? (
              <p className="text-sm text-slate-500">No saved addresses yet.</p>
            ) : (
              user.addresses.map((addr) => (
                <div key={addr.id} className="border border-slate-200 rounded-md p-4 bg-white flex justify-between items-start">
                  <div className="text-sm">
                    <div className="font-semibold text-[#090d16]">{addr.label}</div>
                    <div className="text-slate-600 mt-0.5">{addr.fullName} · {addr.mobile}</div>
                    <div className="text-slate-600">{addr.address}, {addr.city}, {addr.state} {addr.pinCode}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label="Delete address"
                    className="text-slate-400 hover:text-red-600 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddAddress} className="lg:col-span-6 border border-slate-200 rounded-md p-6 bg-slate-50 space-y-3">
            <h3 className="font-display text-base font-bold text-[#090d16]">Add Delivery Address</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Label (Home, Office)"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
              />
              <input
                type="text"
                required
                placeholder="Recipient Name"
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                className="h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
              />
            </div>
            <input
              type="tel"
              required
              placeholder="Mobile Number"
              value={newMobile}
              onChange={(e) => setNewMobile(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
            />
            <input
              type="text"
              required
              placeholder="Street Address"
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="City"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                className="h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={newState}
                onChange={(e) => setNewState(e.target.value)}
                className="h-10 px-3 bg-white border border-slate-300 rounded-md text-sm"
              />
              <input
                type="text"
                required
                placeholder="PIN Code"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                className="h-10 px-3 bg-white border border-slate-300 rounded-md text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-5 bg-[#090d16] hover:bg-[#1e3a8a] text-white text-sm font-semibold rounded-md"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {accountTab === 'wishlist' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlistProducts.length > 0 ? (
            wishlistProducts.map((p) => <ProductCard key={p.productId} product={p} />)
          ) : (
            <p className="text-sm text-slate-500 col-span-full">Your wishlist is currently empty.</p>
          )}
        </div>
      )}
    </main>
  );
}
