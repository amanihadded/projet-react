import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { productsApi } from '../api/services';
import { useFavorites } from '../hooks/useFavorites';
import type { Product } from '../types';
import ProductCard from '../components/ProductCard';

export default function Favorites() {
  const { ids } = useFavorites();
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    Promise.all(ids.map((id) => productsApi.get(id).catch(() => null))).then((list) =>
      setProducts(list.filter((p): p is Product => p !== null))
    );
  }, [ids]);

  return (
    <main className="container page">
      <div className="section-head">
        <h2>Mes favoris</h2>
      </div>
      {ids.length === 0 ? (
        <div className="card empty">
          <span className="empty__icon">
            <Heart size={40} />
          </span>
          <p className="muted">Touchez le cœur d’un produit pour le retrouver ici.</p>
          <Link to="/" className="btn btn--primary">
            Explorer
          </Link>
        </div>
      ) : (
        <div className="grid">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}
