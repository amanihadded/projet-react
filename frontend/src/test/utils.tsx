import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import type { Cart, Product } from '../types';

export function renderWithProviders(ui: ReactElement, route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>
  );
}

export const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  _id: 'p1',
  name: 'UltraBook Air 14',
  brand: 'Nova',
  description: 'Un super ordinateur',
  price: 1199,
  category: 'laptops',
  stock: 10,
  image: '',
  rating: 4.5,
  features: ['SSD'],
  isFeatured: false,
  ...overrides,
});

export const makeCart = (items: { product: Product; quantity: number }[]): Cart => ({
  sessionId: 'cart-1',
  items,
  count: items.reduce((n, i) => n + i.quantity, 0),
  subtotal: items.reduce((s, i) => s + i.product.price * i.quantity, 0),
});
