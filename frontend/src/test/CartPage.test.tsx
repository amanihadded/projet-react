import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import CartPage from '../pages/CartPage';
import type { Cart } from '../types';
import { makeCart, makeProduct, renderWithProviders } from './utils';

const updateQuantity = vi.fn();
const removeItem = vi.fn();
let cart: Cart | null = null;

vi.mock('../context/CartContext', () => ({
  useCart: () => ({ cart, loading: false, updateQuantity, removeItem }),
}));

describe('<CartPage />', () => {
  beforeEach(() => {
    updateQuantity.mockReset();
    removeItem.mockReset();
  });

  it('affiche un état vide', () => {
    cart = makeCart([]);
    renderWithProviders(<CartPage />);
    expect(screen.getByText(/votre panier est vide/i)).toBeInTheDocument();
  });

  it('liste les articles et le total', () => {
    cart = makeCart([
      { product: makeProduct({ _id: 'a', price: 10 }), quantity: 2 },
      { product: makeProduct({ _id: 'b', name: 'Casque', price: 5 }), quantity: 1 },
    ]);
    renderWithProviders(<CartPage />);
    expect(screen.getAllByTestId('cart-item')).toHaveLength(2);
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/^25\sDT$/);
  });

  it('modifie la quantité et supprime un article', async () => {
    cart = makeCart([{ product: makeProduct({ _id: 'a' }), quantity: 2 }]);
    renderWithProviders(<CartPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Augmenter' }));
    expect(updateQuantity).toHaveBeenCalledWith('a', 3);

    await userEvent.click(screen.getByRole('button', { name: 'Diminuer' }));
    expect(updateQuantity).toHaveBeenCalledWith('a', 1);

    await userEvent.click(screen.getByRole('button', { name: /supprimer/i }));
    expect(removeItem).toHaveBeenCalledWith('a');
  });

  it('bloque l’augmentation au-delà du stock', () => {
    cart = makeCart([{ product: makeProduct({ stock: 2 }), quantity: 2 }]);
    renderWithProviders(<CartPage />);
    expect(screen.getByRole('button', { name: 'Augmenter' })).toBeDisabled();
  });
});
