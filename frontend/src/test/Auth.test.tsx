import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import { vi } from 'vitest';
import Auth from '../pages/Auth';
import { renderWithProviders } from './utils';

const login = vi.fn();
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ login, register: vi.fn() }) }));

describe('<Auth />', () => {
  it('affiche l’erreur renvoyée par le serveur', async () => {
    login.mockRejectedValue(
      new AxiosError('401', '401', undefined, undefined, { data: { message: 'Identifiants incorrects' }, status: 401 } as never)
    );
    renderWithProviders(<Auth mode="login" />);

    await userEvent.type(screen.getByLabelText('Email'), 'a@b.co');
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /se connecter/i }));

    expect(login).toHaveBeenCalledWith('a@b.co', 'wrong');
    expect(await screen.findByText('Identifiants incorrects')).toBeInTheDocument();
  });

  it('affiche le champ Nom en mode inscription', () => {
    renderWithProviders(<Auth mode="register" />);
    expect(screen.getByLabelText('Nom')).toBeInTheDocument();
  });
});
