import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, Package, ShoppingBag, Users } from 'lucide-react';
import { adminApi } from '../../api/services';
import { errorMessage } from '../../api/client';
import type { AdminStats } from '../../types';
import { ProductImage, Spinner, StatusBadge } from '../../components/ui';
import { formatDate, formatPrice } from '../../utils/format';

export default function Dashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .stats()
      .then(setStats)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!stats) return <Spinner />;

  const max = Math.max(1, ...stats.last7Days.map((d) => d.revenue));
  const cards = [
    { label: "Chiffre d'affaires", value: formatPrice(stats.revenue), icon: Banknote },
    { label: 'Commandes', value: stats.orders, icon: ShoppingBag },
    { label: 'Produits', value: stats.products, icon: Package },
    { label: 'Utilisateurs', value: stats.users, icon: Users },
  ];

  return (
    <>
      <div className="page-title">
        <h1>Tableau de bord</h1>
        <Link to="/admin/products/new" className="btn btn--primary btn--sm">
          + Nouveau produit
        </Link>
      </div>

      <div className="stats">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="stat">
            <span className="stat__icon">
              <Icon size={20} />
            </span>
            <span className="muted">{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="row between">
            <h3>Ventes des 7 derniers jours</h3>
            <span className="muted" style={{ fontSize: 13 }}>
              {stats.statusCounts.paid || 0} payée(s) · {stats.statusCounts.pending || 0} en attente
            </span>
          </div>
          <div className="chart">
            {stats.last7Days.map((d) => (
              <div key={d.date} className="chart__bar" title={`${formatPrice(d.revenue)} — ${d.orders} commande(s)`}>
                <div style={{ height: `${(d.revenue / max) * 100}%` }} />
                {new Date(d.date).toLocaleDateString('fr-TN', { weekday: 'short', timeZone: 'UTC' })}
              </div>
            ))}
          </div>
        </section>

        <section className="card stack">
          <h3>Stock faible</h3>
          {stats.lowStock.length === 0 && <p className="muted">Tous les stocks sont OK 🎉</p>}
          {stats.lowStock.map((p) => (
            <Link key={p._id} to={`/admin/products/${p._id}`} className="row">
              <div className="thumb">
                <ProductImage src={p.image} alt={p.name} />
              </div>
              <span className="grow">{p.name}</span>
              <span className={`status ${p.stock === 0 ? 'status--failed' : 'status--pending'}`}>{p.stock} restant(s)</span>
            </Link>
          ))}
        </section>
      </div>

      <section className="card" style={{ marginTop: 20 }}>
        <div className="row between" style={{ marginBottom: 8 }}>
          <h3>Dernières commandes</h3>
          <Link to="/admin/orders" className="see-all">
            Tout voir
          </Link>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Commande</th>
                <th>Client</th>
                <th>Date</th>
                <th>Montant</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentOrders.map((o) => (
                <tr key={o._id}>
                  <td>#{o._id.slice(-8).toUpperCase()}</td>
                  <td>{o.email}</td>
                  <td>{formatDate(o.createdAt)}</td>
                  <td>{formatPrice(o.totalAmount, o.currency)}</td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
