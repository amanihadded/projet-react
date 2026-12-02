export type Category = 'laptops' | 'phones' | 'audio' | 'accessories' | 'gaming' | 'components';

export interface Product {
  _id: string;
  name: string;
  brand: string;
  description: string;
  price: number;
  category: Category;
  stock: number;
  image: string;
  rating: number;
  features: string[];
  isFeatured: boolean;
  createdAt?: string;
}

export interface ProductList {
  items: Product[];
  total: number;
  page: number;
  pages: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Cart {
  sessionId: string;
  items: CartItem[];
  count: number;
  subtotal: number;
}

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'shipped' | 'delivered' | 'cancelled';

export interface ShippingInfo {
  fullName: string;
  address: string;
  city: string;
  postalCode: string;
  phone?: string;
  country?: string;
}

export interface Order {
  _id: string;
  email: string;
  shipping: ShippingInfo;
  items: { product: string; name: string; image: string; price: number; quantity: number }[];
  totalAmount: number;
  currency: string;
  chargedAmount?: number;
  chargedCurrency?: string;
  status: OrderStatus;
  createdAt: string;
  paidAt?: string;
  user?: { name: string; email: string } | string | null;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt?: string;
}

export interface AdminStats {
  products: number;
  users: number;
  orders: number;
  revenue: number;
  statusCounts: Partial<Record<OrderStatus, number>>;
  last7Days: { date: string; revenue: number; orders: number }[];
  lowStock: Pick<Product, '_id' | 'name' | 'stock' | 'image'>[];
  recentOrders: Pick<Order, '_id' | 'email' | 'totalAmount' | 'currency' | 'status' | 'createdAt'>[];
}
