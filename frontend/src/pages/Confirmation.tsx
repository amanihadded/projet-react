import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Clock, X } from 'lucide-react';
import { paymentsApi } from '../api/services';
import { errorMessage } from '../api/client';
import { useCart } from '../context/CartContext';
import type { Order } from '../types';
import { Spinner, StatusBadge } from '../components/ui';
import { formatPrice } from '../utils/format';

export default function Confirmation() {
  const { orderId = '' } = useParams();
  const { refresh } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');

  // Le webhook peut arriver avec un léger délai : on vérifie quelques fois
  useEffect(() => {
    let cancelled = false;
    let attempts = 0;
    const check = async () => {
      try {
        const o = await paymentsApi.verify(orderId);
        if (cancelled) return;
        setOrder(o);
        if (o.status === 'pending' && ++attempts < 8) setTimeout(check, 1500);
        else refresh();
      } catch (err) {
        if (!cancelled) setError(errorMessage(err));
      }
    };
    check();
    return () => {
      cancelled = true;
    };
  }, [orderId, refresh]);

  if (error)
    return (
      <main className="container page">
        <div className="alert">{error}</div>
      </main>
    );
  if (!order) return <Spinner />;

  const paid = ['paid', 'shipped', 'delivered'].includes(order.status);
  const failed = order.status === 'failed';
  const Icon = paid ? Check : failed ? X : Clock;

  return (
    <main className="container page">
      <div className="card confirm">
        <div className="confirm__icon" style={{ background: paid ? 'var(--success)' : failed ? 'var(--danger)' : 'var(--star)' }}>
          <Icon size={54} />
        </div>
        <h1 style={{ marginBottom: 8 }}>{paid ? 'Merci pour votre commande !' : failed ? 'Paiement refusé' : 'Paiement en cours de validation'}</h1>
        <p className="muted" style={{ marginBottom: 18 }}>
          {paid
            ? `Un récapitulatif a été envoyé à ${order.email}.`
            : failed
              ? 'Votre carte a été refusée. Vous pouvez réessayer.'
              : 'Nous attendons la confirmation de Stripe…'}
        </p>
        <div className="stack" style={{ textAlign: 'left', gap: 8 }}>
          <div className="summary-row">
            <span>Commande</span>
            <code>#{order._id.slice(-8).toUpperCase()}</code>
          </div>
          <div className="summary-row">
            <span>Statut</span>
            <StatusBadge status={order.status} />
          </div>
          {order.items.map((i) => (
            <div key={i.product} className="summary-row">
              <span>
                {i.name} × {i.quantity}
              </span>
              <span>{formatPrice(i.price * i.quantity)}</span>
            </div>
          ))}
          <div className="summary-row total">
            <span>Total</span>
            <span>{formatPrice(order.totalAmount, order.currency)}</span>
          </div>
          {order.chargedAmount && order.chargedCurrency && order.chargedCurrency !== order.currency && (
            <div className="summary-row" style={{ fontSize: 13 }}>
              <span>Débité sur la carte</span>
              <span>{formatPrice(order.chargedAmount, order.chargedCurrency)}</span>
            </div>
          )}
        </div>
        <div className="row" style={{ justifyContent: 'center', marginTop: 22 }}>
          <Link to="/" className="btn btn--primary">
            Continuer mes achats
          </Link>
          {failed && (
            <Link to="/cart" className="btn btn--ghost">
              Retour au panier
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
