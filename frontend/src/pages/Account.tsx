import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { ordersApi } from '../api/services';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Order } from '../types';
import { ProductImage, Spinner, StatusBadge } from '../components/ui';
import { formatDate, formatPrice } from '../utils/format';

/** Profil + suivi des commandes de l'utilisateur connecté. */
export default function Account() {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    ordersApi
      .mine()
      .then(setOrders)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <main className="container page">
      <div className="card row between" style={{ marginBottom: 24, flexWrap: 'wrap' }}>
        <div className="row">
          <span className="avatar" style={{ width: 56, height: 56, fontSize: 22 }}>
            {user?.name[0]?.toUpperCase()}
          </span>
          <div>
            <h2>{user?.name}</h2>
            <p className="muted">{user?.email}</p>
          </div>
        </div>
        <div className="row">
          {user?.role === 'admin' && (
            <Link to="/admin" className="btn btn--dark btn--sm">
              Espace admin
            </Link>
          )}
          <button className="btn btn--ghost btn--sm" onClick={logout}>
            Déconnexion
          </button>
        </div>
      </div>

      <div className="section-head">
        <h2>Mes commandes</h2>
      </div>
      {error && <div className="alert">{error}</div>}
      {!orders && !error ? (
        <Spinner />
      ) : orders?.length === 0 ? (
        <div className="card empty">
          <span className="empty__icon">
            <Package size={40} />
          </span>
          <p className="muted">Aucune commande pour le moment.</p>
        </div>
      ) : (
        <div className="stack">
          {orders?.map((o) => (
            <Link key={o._id} to={`/confirmation/${o._id}`} className="line-item">
              <div className="line-item__img">
                <ProductImage src={o.items[0]?.image} alt={o.items[0]?.name || ''} />
              </div>
              <div className="line-item__info">
                <h3>#{o._id.slice(-8).toUpperCase()}</h3>
                <p>
                  {formatDate(o.createdAt)} · {o.items.reduce((n, i) => n + i.quantity, 0)} article(s)
                </p>
              </div>
              <StatusBadge status={o.status} />
              <strong>{formatPrice(o.totalAmount, o.currency)}</strong>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
