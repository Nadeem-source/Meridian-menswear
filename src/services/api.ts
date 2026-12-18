import {
  CartItem,
  Category,
  ContactMessage,
  Coupon,
  CustomerRecord,
  DashboardStats,
  InventoryRecord,
  Order,
  OrderStatus,
  Product,
  Review,
  UserProfile,
  WebsiteSettings,
} from '../types/ecommerce';

// In-memory session token (never stored in localStorage/sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export interface BackendConfigStatus {
  configured: boolean;
  source: 'env' | 'runtime' | 'none';
  maskedUrl: string | null;
}

export interface GasHealthData {
  status: string;
  spreadsheetName: string;
  totalSheets: number;
  missingSheets: string[];
  hasAdmin: boolean;
  timestamp: string;
}

export class ApiError extends Error {
  notConfigured?: boolean;
  status?: number;
  constructor(message: string, opts?: { notConfigured?: boolean; status?: number }) {
    super(message);
    this.name = 'ApiError';
    this.notConfigured = opts?.notConfigured;
    this.status = opts?.status;
  }
}

async function callGas<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch('/api/gas', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action, ...payload }),
  });

  const json = await res.json().catch(() => ({
    success: false,
    error: 'Unexpected response from server.',
  }));

  if (!res.ok || !json.success) {
    throw new ApiError(json.error || 'Request failed.', {
      notConfigured: Boolean(json.notConfigured),
      status: res.status,
    });
  }

  return json.data as T;
}

export const api = {
  async getConfigStatus(): Promise<BackendConfigStatus> {
    const res = await fetch('/api/config');
    return res.json();
  },

  async connectAppsScript(url: string): Promise<GasHealthData> {
    const res = await fetch('/api/config/apps-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new ApiError(json.error || 'Connection failed', { status: res.status });
    }
    return json.data as GasHealthData;
  },

  async getAppsScriptSource(): Promise<string> {
    const res = await fetch('/api/gas/source');
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Could not load Code.gs');
    return json.source as string;
  },

  health: () => callGas<GasHealthData>('health'),
  setupDatabase: () => callGas<{ initialized: boolean; spreadsheetId: string; sheets: string[] }>('setupDatabase'),

  // Products & Categories
  getProducts: (params?: { category?: string; search?: string; includeInactive?: boolean }) =>
    callGas<Product[]>('getProducts', params || {}),
  getProductById: (productId: string) => callGas<Product>('getProductById', { productId }),
  addProduct: (product: Partial<Product>) => callGas<Product>('addProduct', product as Record<string, unknown>),
  updateProduct: (product: Partial<Product> & { productId: string }) =>
    callGas<Product>('updateProduct', product as Record<string, unknown>),
  deleteProduct: (productId: string) => callGas<{ deleted: boolean }>('deleteProduct', { productId }),

  getCategories: () => callGas<Category[]>('getCategories'),
  saveCategory: (cat: Partial<Category>) => callGas<Category>('saveCategory', cat as Record<string, unknown>),
  deleteCategory: (categoryId: string) => callGas<{ deleted: boolean }>('deleteCategory', { categoryId }),

  // Auth & Profile
  registerUser: (data: { name: string; email: string; phone: string; password: string }) =>
    callGas<{ token: string; user: UserProfile }>('registerUser', data),
  loginUser: (data: { email: string; password: string }) =>
    callGas<{ token: string; user: UserProfile }>('loginUser', data),
  claimAdmin: (data: { name: string; email: string; phone?: string; password: string }) =>
    callGas<{ token: string; user: UserProfile }>('claimAdmin', data),
  forgotPassword: (email: string) => callGas<{ message: string; emailSent?: boolean }>('forgotPassword', { email }),
  resetPassword: (data: { email: string; code: string; newPassword: string }) =>
    callGas<{ reset: boolean; message: string }>('resetPassword', data),
  getUserProfile: () => callGas<UserProfile>('getUserProfile'),
  updateUserProfile: (updates: Partial<UserProfile>) =>
    callGas<UserProfile>('updateUserProfile', updates as Record<string, unknown>),
  syncCart: (cart: CartItem[]) => callGas<{ synced: boolean; count: number }>('addToCart', { cart }),

  // Orders & Coupons
  applyCoupon: (code: string, subtotal: number) =>
    callGas<{ code: string; discountType: string; discountValue: number; discountAmount: number }>('applyCoupon', {
      code,
      subtotal,
    }),
  createOrder: (payload: {
    customerName: string;
    mobile: string;
    email: string;
    address: string;
    state: string;
    city: string;
    pinCode: string;
    paymentMethod: 'Cash on Delivery' | 'Online Payment';
    couponCode?: string;
    idempotencyKey: string;
    items: Array<{
      productId: string;
      selectedSize: string;
      selectedColor: string;
      quantity: number;
    }>;
  }) => callGas<{ order: Order; items: Order['items']; deduplicated?: boolean }>('createOrder', payload),
  getOrders: () => callGas<Order[]>('getOrders'),
  trackOrder: (orderId: string, contact: string) => callGas<Order>('trackOrder', { orderId, contact }),
  updateOrderStatus: (orderId: string, orderStatus: OrderStatus) =>
    callGas<Order>('updateOrderStatus', { orderId, orderStatus }),

  // Reviews
  getReviews: (productId?: string) => callGas<Review[]>('getReviews', productId ? { productId } : {}),
  addReview: (data: { productId: string; customerName: string; rating: number; title: string; comment: string }) =>
    callGas<Review>('addReview', data),
  updateReviewStatus: (reviewId: string, status: 'Approved' | 'Hidden') =>
    callGas<Review>('updateReviewStatus', { reviewId, status }),
  deleteReview: (reviewId: string) => callGas<{ deleted: boolean }>('deleteReview', { reviewId }),

  // Admin Management
  getCoupons: () => callGas<Coupon[]>('getCoupons'),
  saveCoupon: (coupon: Partial<Coupon>) => callGas<Coupon>('saveCoupon', coupon as Record<string, unknown>),
  deleteCoupon: (couponId: string) => callGas<{ deleted: boolean }>('deleteCoupon', { couponId }),
  getCustomers: () => callGas<CustomerRecord[]>('getCustomers'),
  getInventory: () => callGas<InventoryRecord[]>('getInventory'),
  updateInventory: (data: { productId: string; stockQuantity: number; lowStockThreshold?: number; warehouseLocation?: string }) =>
    callGas<{ updated: boolean }>('updateInventory', data),
  getWebsiteSettings: () => callGas<WebsiteSettings>('getWebsiteSettings'),
  updateWebsiteSettings: (settings: Partial<WebsiteSettings>) =>
    callGas<WebsiteSettings>('updateWebsiteSettings', settings as Record<string, unknown>),
  getContactMessages: () => callGas<ContactMessage[]>('getContactMessages'),
  updateContactStatus: (messageId: string, status: 'Open' | 'Resolved') =>
    callGas<ContactMessage>('updateContactStatus', { messageId, status }),
  getDashboardStats: () => callGas<DashboardStats>('getDashboardStats'),

  // Public Support & Newsletter
  submitContactMessage: (data: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    orderId?: string;
    message: string;
  }) => callGas<ContactMessage>('submitContactMessage', data),
  subscribeNewsletter: (email: string) => callGas<{ subscribed: boolean; email: string }>('subscribeNewsletter', { email }),
};
