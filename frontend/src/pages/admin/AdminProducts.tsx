import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { productsApi } from '../../api/services';
import { errorMessage } from '../../api/client';
import type { Product } from '../../types';
import { ProductImage, Spinner } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { CATEGORY_LABELS, formatPrice } from '../../utils/format';

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [search, setSearch] = useState('');
  const toast = useToast();

  useEffect(() => {
    const t = setTimeout(() => {
      productsApi
        .list({ search, limit: 100 })
        .then((r) => setProducts(r.items))
        .catch((err) => toast.show(errorMessage(err), 'error'));
    }, 250);
    return () => clearTimeout(t);
  }, [search, toast]);

  const remove = async (p: Product) => {
    if (!window.confirm(`Supprimer « ${p.name} » ?`)) return;
    try {
      await productsApi.remove(p._id);
      setProducts((list) => list?.filter((x) => x._id !== p._id) || null);
      toast.show('Produit supprimé');
    } catch (err) {
      toast.show(errorMessage(err), 'error');
    }
  };

  return (
    <>
      <div className="page-title">
        <h1>Produits</h1>
        <Link to="/admin/products/new" className="btn btn--primary btn--sm">
          <Plus size={16} /> Ajouter
        </Link>
      </div>

      <div className="card">
        <div className="search" style={{ maxWidth: 360, margin: '0 0 16px', boxShadow: 'none', border: '1.5px solid var(--line)' }}>
          <Search size={16} color="#8b9099" />
          <input placeholder="Filtrer…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {!products ? (
          <Spinner />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Catégorie</th>
                  <th>Prix</th>
                  <th>Stock</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="row">
                        <div className="thumb">
                          <ProductImage src={p.image} alt={p.name} />
                        </div>
                        <div>
                          <strong>{p.name}</strong>
                          <div className="muted" style={{ fontSize: 12 }}>
                            {p.brand}
                            {p.isFeatured && ' · ⭐ mis en avant'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{CATEGORY_LABELS[p.category]}</td>
                    <td>{formatPrice(p.price)}</td>
                    <td>
                      <span className={`status ${p.stock === 0 ? 'status--failed' : p.stock <= 5 ? 'status--pending' : 'status--paid'}`}>{p.stock}</span>
                    </td>
                    <td>
                      <div className="row" style={{ justifyContent: 'flex-end' }}>
                        <Link to={`/admin/products/${p._id}`} className="icon-btn icon-btn--sm" aria-label={`Modifier ${p.name}`}>
                          <Pencil size={15} />
                        </Link>
                        <button className="icon-btn icon-btn--sm" aria-label={`Supprimer ${p.name}`} onClick={() => remove(p)}>
                          <Trash2 size={15} color="#e5484d" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
