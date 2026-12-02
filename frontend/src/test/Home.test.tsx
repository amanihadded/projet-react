import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import { vi } from 'vitest';
import Home from '../pages/Home';
import { productsApi } from '../api/services';
import { makeProduct, renderWithProviders } from './utils';

vi.mock('../api/services', () => ({ productsApi: { list: vi.fn() } }));
vi.mock('../context/CartContext', () => ({ useCart: () => ({ addToCart: vi.fn() }) }));

const list = () => vi.mocked(productsApi.list);
const empty = { items: [], total: 0, page: 1, pages: 1 };

describe('<Home />', () => {
  it('affiche les produits renvoyés par l’API', async () => {
    list().mockResolvedValue({
      items: [makeProduct({ _id: '1', name: 'Alpha' }), makeProduct({ _id: '2', name: 'Beta' })],
      total: 2,
      page: 1,
      pages: 1,
    });
    renderWithProviders(<Home />);
    expect(await screen.findAllByTestId('product-card')).toHaveLength(2);
    expect(screen.getByText('Beta')).toBeInTheDocument();
  });

  it('affiche une erreur si l’API est injoignable', async () => {
    list().mockImplementation(async () => {
      throw new AxiosError('Network Error');
    });
    renderWithProviders(<Home />);
    expect(await screen.findByText(/serveur injoignable/i)).toBeInTheDocument();
  });

  it('filtre par catégorie au clic sur un onglet', async () => {
    list().mockResolvedValue(empty);
    renderWithProviders(<Home />);
    await userEvent.click(screen.getByRole('button', { name: 'Audio' }));
    await waitFor(() => expect(list()).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'audio' })));
  });

  it('affiche un message quand aucun produit ne correspond', async () => {
    list().mockResolvedValue(empty);
    renderWithProviders(<Home />, '/?search=zzz');
    expect(await screen.findByText(/aucun produit/i)).toBeInTheDocument();
    expect(screen.getByText(/résultats pour « zzz »/i)).toBeInTheDocument();
  });
});
