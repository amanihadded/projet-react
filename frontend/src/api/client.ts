import axios, { AxiosError } from 'axios';

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || 'http://localhost:5000';

const CART_KEY = 'techleaf_cart_id';
const TOKEN_KEY = 'techleaf_token';

/** Identifiant anonyme du panier, persistant dans le navigateur. */
export function getCartId(): string {
  let id = localStorage.getItem(CART_KEY);
  if (!id) {
    id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(CART_KEY, id);
  }
  return id;
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const api = axios.create({ baseURL: `${API_URL}/api` });

api.interceptors.request.use((config) => {
  config.headers.set('X-Cart-Id', getCartId());
  const token = tokenStore.get();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

/** Extrait un message lisible d'une erreur Axios. */
export function errorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as { message?: string; details?: Record<string, string> } | undefined;
    if (data?.details) return Object.values(data.details).join(' · ');
    if (data?.message) return data.message;
    if (!err.response) return 'Serveur injoignable. Vérifiez que l’API est démarrée.';
  }
  return err instanceof Error ? err.message : 'Une erreur est survenue';
}

/** Les images uploadées sont servies par l'API (chemin relatif /api/images/:id). */
export function imageUrl(src?: string): string {
  if (!src) return '';
  if (/^(https?:|data:|blob:)/.test(src)) return src;
  return `${API_URL}${src.startsWith('/') ? '' : '/'}${src}`;
}
