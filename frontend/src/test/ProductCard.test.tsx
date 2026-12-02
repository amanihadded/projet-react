import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import ProductCard from '../components/ProductCard';
import { makeProduct, renderWithProviders } from './utils';

const addToCart = vi.fn();
vi.mock('../context/CartContext', () => ({ useCart: () => ({ addToCart }) }));

describe('<ProductCard />', () => {
  beforeEach(() => addToCart.mockReset());

  it('affiche la marque, le nom et le prix', () => {
    renderWithProviders(<ProductCard product={makeProduct()} />);
    expect(screen.getByText('Nova')).toBeInTheDocument();
    expect(screen.getByText('UltraBook Air 14')).toBeInTheDocument();
    expect(screen.getByText(/1\s?199\sDT/)).toBeInTheDocument();
  });

  it('ajoute le produit au panier au clic', async () => {
    renderWithProviders(<ProductCard product={makeProduct()} />);
    await userEvent.click(screen.getByRole('button', { name: /ajouter ultrabook air 14 au panier/i }));
    expect(addToCart).toHaveBeenCalledWith('p1');
  });

  it('désactive l’ajout quand le produit est en rupture', () => {
    renderWithProviders(<ProductCard product={makeProduct({ stock: 0 })} />);
    expect(screen.getByText('Rupture')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /au panier/i })).toBeDisabled();
  });

  it('signale un stock faible', () => {
    renderWithProviders(<ProductCard product={makeProduct({ stock: 3 })} />);
    expect(screen.getByText('Plus que 3')).toBeInTheDocument();
  });

  it('bascule le favori', async () => {
    renderWithProviders(<ProductCard product={makeProduct()} />);
    await userEvent.click(screen.getByRole('button', { name: /ajouter aux favoris/i }));
    expect(screen.getByRole('button', { name: /retirer des favoris/i })).toBeInTheDocument();
  });
});
