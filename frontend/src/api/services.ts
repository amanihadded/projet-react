import { api } from './client';
import type { AdminStats, Cart, Order, OrderStatus, Product, ProductList, ShippingInfo, User } from '../types';

export interface ProductQuery {
  category?: string;
  search?: string;
  sort?: string;
  featured?: boolean;
  page?: number;
  limit?: number;
}

export const productsApi = {
  list: (params: ProductQuery = {}) => api.get<ProductList>('/products', { params }).then((r) => r.data),
  get: (id: string) => api.get<Product>(`/products/${id}`).then((r) => r.data),
  categories: () => api.get<string[]>('/products/categories').then((r) => r.data),
  create: (data: Partial<Product>) => api.post<Product>('/products', data).then((r) => r.data),
  update: (id: string, data: Partial<Product>) => api.put<Product>(`/products/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/products/${id}`),
};

export const cartApi = {
  get: () => api.get<Cart>('/cart').then((r) => r.data),
  add: (productId: string, quantity = 1) => api.post<Cart>('/cart/items', { productId, quantity }).then((r) => r.data),
  update: (productId: string, quantity: number) =>
    api.patch<Cart>(`/cart/items/${productId}`, { quantity }).then((r) => r.data),
  remove: (productId: string) => api.delete<Cart>(`/cart/items/${productId}`).then((r) => r.data),
  clear: () => api.delete<Cart>('/cart').then((r) => r.data),
};

export const paymentsApi = {
  createIntent: (email: string, shipping: ShippingInfo) =>
    api
      .post<{ clientSecret: string; orderId: string; amount: number; chargedAmount: number; chargedCurrency: string }>(
        '/payments/create-intent',
        { email, shipping }
      )
      .then((r) => r.data),
  verify: (orderId: string) => api.post<Order>(`/payments/verify/${orderId}`).then((r) => r.data),
};

export const ordersApi = {
  get: (id: string) => api.get<Order>(`/orders/${id}`).then((r) => r.data),
  mine: () => api.get<Order[]>('/orders/mine').then((r) => r.data),
};

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ token: string; user: User }>('/auth/login', { email, password }).then((r) => r.data),
  register: (name: string, email: string, password: string) =>
    api.post<{ token: string; user: User }>('/auth/register', { name, email, password }).then((r) => r.data),
  me: () => api.get<User>('/auth/me').then((r) => r.data),
};

export const adminApi = {
  stats: () => api.get<AdminStats>('/admin/stats').then((r) => r.data),
  orders: (status?: string) => api.get<Order[]>('/admin/orders', { params: { status } }).then((r) => r.data),
  setOrderStatus: (id: string, status: OrderStatus) =>
    api.patch<Order>(`/admin/orders/${id}/status`, { status }).then((r) => r.data),
  users: () => api.get<User[]>('/admin/users').then((r) => r.data),
  uploadImage: (file: Blob, filename = 'image.jpg') => {
    const form = new FormData();
    form.append('image', file, filename);
    return api.post<{ id: string; url: string }>('/images', form).then((r) => r.data);
  },
};
