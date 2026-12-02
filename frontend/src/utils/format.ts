/** Prix en dinars tunisiens : « 3 999 DT », « 12,5 DT » (jusqu'à 3 décimales = millimes). */
export const formatPrice = (value: number, currency = 'TND') => {
  const code = currency.toUpperCase();
  return new Intl.NumberFormat(code === 'TND' ? 'fr-TN' : 'fr-FR', {
    style: 'currency',
    currency: code,
    minimumFractionDigits: code === 'TND' ? 0 : 2,
    maximumFractionDigits: code === 'TND' ? 3 : 2,
  }).format(value);
};

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('fr-TN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

export const GOUVERNORATS = [
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba', 'Kairouan', 'Kasserine', 'Kébili',
  'Le Kef', 'Mahdia', 'La Manouba', 'Médenine', 'Monastir', 'Nabeul', 'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse',
  'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
];

export const CATEGORY_LABELS: Record<string, string> = {
  all: 'Tout',
  laptops: 'Ordinateurs',
  phones: 'Smartphones',
  audio: 'Audio',
  accessories: 'Accessoires',
  gaming: 'Gaming',
  components: 'Écrans & composants',
};

export const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente',
  paid: 'Payée',
  failed: 'Échouée',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
};
