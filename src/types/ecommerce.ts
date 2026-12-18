export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface Product {
  productId: string;
  name: string;
  category: string;
  description: string;
  images: string[];
  originalPrice: number;
  sellingPrice: number;
  discountPercentage: number;
  availableSizes: string[];
  availableColors: string[];
  stockQuantity: number;
  rating: number;
  reviewCount: number;
  status: 'Active' | 'Draft' | 'Archived';
  tags: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  status: 'Active' | 'Hidden';
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  mobile: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault?: boolean;
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  addresses: Address[];
  cart?: CartItem[];
  wishlist?: string[];
  createdAt?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  category: string;
  image: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  sellingPrice: number;
  originalPrice: number;
  stockQuantity: number;
}

export interface OrderItem {
  orderItemId?: string;
  orderId?: string;
  productId: string;
  productName: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  orderId: string;
  userId: string;
  customerName: string;
  mobile: string;
  email: string;
  address: string;
  state: string;
  city: string;
  pinCode: string;
  subtotal: number;
  discount: number;
  couponCode: string;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: 'Cash on Delivery' | 'Online Payment';
  paymentStatus: string;
  orderStatus: OrderStatus;
  createdAt: string;
  updatedAt?: string;
  items: OrderItem[];
}

export interface Review {
  reviewId: string;
  productId: string;
  productName?: string;
  userId?: string;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  status: 'Approved' | 'Hidden';
  createdAt: string;
}

export interface Coupon {
  couponId: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  expiresAt: string;
  active: boolean;
  usageCount: number;
}

export interface CustomerRecord {
  customerId: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string;
  createdAt: string;
}

export interface InventoryRecord {
  inventoryId: string;
  productId: string;
  productName: string;
  sku: string;
  stockQuantity: number;
  lowStockThreshold: number;
  warehouseLocation: string;
  lastUpdated: string;
}

export interface ContactMessage {
  messageId: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  orderId: string;
  message: string;
  type: 'Enquiry' | 'Newsletter';
  status: 'Open' | 'Resolved' | 'Active';
  createdAt: string;
}

export interface WebsiteSettings {
  storeName: string;
  tagline: string;
  supportEmail: string;
  whatsappNumber: string;
  freeShippingThreshold: string;
  standardShippingFee: string;
  codEnabled: string;
  onlinePaymentEnabled: string;
  promoBannerText: string;
}

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
  pendingOrders: number;
  lowStockCount: number;
  recentOrders: Order[];
  revenueSeries: { date: string; revenue: number }[];
  statusCounts: Record<string, number>;
  categoryCounts: Record<string, number>;
}
