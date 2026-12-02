import { useEffect, useState } from 'react';
import { adminApi } from '../../api/services';
import { errorMessage } from '../../api/client';
import type { Order, OrderStatus } from '../../types';
import { Spinner, StatusBadge } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { STATUS_LABELS, formatDate, formatPrice } from '../../utils/format';

const STATUSES = Object.keys(STATUS_LABELS) as OrderStatus[];

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState('');
  const toast = useToast();

  useEffect(() => {
    setOrders(null);
    adminApi
      .orders(filter || undefined)
      .then(setOrders)
      .catch((err) => toast.show(errorMessage(err), 'error'));
  }, [filter, toast]);

  const changeStatus = async (id: string, status: OrderStatus) => {
    try {
      const updated = await adminApi.setOrderStatus(id, status);
      setOrders((list) => list?.map((o) => (o._id === id ? { ...o, status: updated.status } : o)) || null);
      toast.show('Statut mis à jour');
    } catch (err) {
      toast.show(errorMessage(err), 'error');
    }
  };

  return (
    <>
      <div className="page-title">
        <h1>Commandes</h1>
      </div>
      <div className="seg" style={{ marginBottom: 16 }}>
        <button className={filter === '' ? 'active' : ''} onClick={() => setFilter('')}>
          Toutes
        </button>
        {STATUSES.map((s) => (
          <button key={s} className={filter === s ? 'active' : ''} onClick={() => setFilter(s)}>
            {STATUS_LABELS[s]}
          </button>
        ))}
      </div>
      <div className="card">
        {!orders ? (
          <Spinner />
        ) : orders.length === 0 ? (
          <p className="muted">Aucune commande.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Commande</th>
                  <th>Client</th>
                  <th>Articles</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Statut</th>
                  <th>Modifier</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td>#{o._id.slice(-8).toUpperCase()}</td>
                    <td>
                      <strong>{o.shipping.fullName}</strong>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {o.email} · {o.shipping.city}
                      </div>
                    </td>
                    <td style={{ fontSize: 13 }}>
                      {o.items.map((i) => (
                        <div key={i.product}>
                          {i.quantity}× {i.name}
                        </div>
                      ))}
                    </td>
                    <td>{formatDate(o.createdAt)}</td>
                    <td>
                      <strong>{formatPrice(o.totalAmount, o.currency)}</strong>
                    </td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td>
                      <select className="select" value={o.status} onChange={(e) => changeStatus(o._id, e.target.value as OrderStatus)} aria-label="Changer le statut">
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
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
