import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { api, errorMessage, getCartId, imageUrl, tokenStore } from '../api/client';

describe('client API', () => {
  it('génère un identifiant de panier stable', () => {
    const id = getCartId();
    expect(id.length).toBeGreaterThan(8);
    expect(getCartId()).toBe(id);
  });

  it('ajoute X-Cart-Id et le token aux requêtes', async () => {
    tokenStore.set('abc');
    const handler = (api.interceptors.request as unknown as { handlers: { fulfilled: (c: InternalAxiosRequestConfig) => InternalAxiosRequestConfig }[] })
      .handlers[0];
    const config = handler.fulfilled({ headers: new AxiosHeaders() } as InternalAxiosRequestConfig);
    expect(config.headers.get('X-Cart-Id')).toBe(getCartId());
    expect(config.headers.get('Authorization')).toBe('Bearer abc');
  });

  it('extrait le message d’erreur du serveur', () => {
    const err = new AxiosError('fail', '400', undefined, undefined, {
      data: { message: 'Stock insuffisant' },
      status: 400,
    } as never);
    expect(errorMessage(err)).toBe('Stock insuffisant');
  });

  it('concatène les erreurs de validation', () => {
    const err = new AxiosError('fail', '400', undefined, undefined, {
      data: { message: 'Données invalides', details: { price: 'Prix négatif', name: 'Nom requis' } },
      status: 400,
    } as never);
    expect(errorMessage(err)).toBe('Prix négatif · Nom requis');
  });

  it('résout les URLs d’images', () => {
    expect(imageUrl('https://x.dev/a.png')).toBe('https://x.dev/a.png');
    expect(imageUrl('/api/images/123')).toMatch(/^http.*\/api\/images\/123$/);
    expect(imageUrl('')).toBe('');
  });
});
