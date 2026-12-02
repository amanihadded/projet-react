import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Leaf } from 'lucide-react';
import { productsApi } from '../api/services';
import { errorMessage } from '../api/client';
import type { Product } from '../types';
import ProductCard from '../components/ProductCard';
import { ProductImage } from '../components/ui';
import { CATEGORY_LABELS, formatPrice } from '../utils/format';

const CATEGORIES = ['all', 'laptops', 'phones', 'audio', 'accessories', 'gaming', 'components'];

export default function Home() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || 'all';
  const search = params.get('search') || '';
  const sort = params.get('sort') || 'newest';

  const [products, setProducts] = useState<Product[]>([]);
  const [featured, setFeatured] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    productsApi
      .list({ featured: true, limit: 1 })
      .then((r) => setFeatured(r.items[0] || null))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    productsApi
      .list({ category, search, sort, limit: 48 })
      .then((r) => setProducts(r.items))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [category, search, sort]);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setParams(next);
  };

  return (
    <main className="container page">
      {!search && (
        <section className="hero">
          <div className="promo">
            <Leaf size={260} className="promo__leaf" />
            <div className="promo__badge">
              <span>
                <strong>-25%</strong>cette semaine
              </span>
            </div>
            <h1>La tech qui vous ressemble.</h1>
            <p>Ordinateurs, audio, smartphones et accessoires sélectionnés avec soin. Paiement sécurisé par Stripe.</p>
            <a href="#popular" className="btn btn--light" style={{ alignSelf: 'flex-start' }}>
              Découvrir <ArrowRight size={18} />
            </a>
          </div>
          {featured && (
            <Link to={`/products/${featured._id}`} className="promo-card">
              <div className="promo-card__img">
                <ProductImage src={featured.image} alt={featured.name} />
              </div>
              <div className="stack" style={{ gap: 10 }}>
                <span className="pct">Coup de cœur</span>
                <h3>{featured.name}</h3>
                <p className="muted">{featured.description.slice(0, 80)}…</p>
                <strong style={{ fontSize: 22 }}>{formatPrice(featured.price)}</strong>
                <span className="btn btn--dark btn--sm" style={{ alignSelf: 'flex-start' }}>
                  Voir le produit
                </span>
              </div>
            </Link>
          )}
        </section>
      )}

      <section id="popular">
        <div className="section-head">
          <h2>{search ? `Résultats pour « ${search} »` : 'Populaires'}</h2>
          {search && (
            <button className="see-all btn btn--ghost btn--sm" onClick={() => update('search', '')}>
              Effacer la recherche
            </button>
          )}
        </div>

        <div className="toolbar">
          <nav className="tabs" aria-label="Catégories" style={{ marginBottom: 0 }}>
            {CATEGORIES.map((c) => (
              <button key={c} className={`tab${category === c ? ' active' : ''}`} onClick={() => update('category', c)}>
                {CATEGORY_LABELS[c]}
              </button>
            ))}
          </nav>
          <select className="select" value={sort} onChange={(e) => update('sort', e.target.value)} aria-label="Trier">
            <option value="newest">Nouveautés</option>
            <option value="price-asc">Prix croissant</option>
            <option value="price-desc">Prix décroissant</option>
            <option value="rating">Mieux notés</option>
          </select>
        </div>

        {error && <div className="alert">{error}</div>}

        {loading ? (
          <div className="grid">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="skeleton" />
            ))}
          </div>
        ) : products.length === 0 && !error ? (
          <div className="empty">
            <p className="muted">Aucun produit ne correspond à votre recherche.</p>
          </div>
        ) : (
          <div className="grid">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
