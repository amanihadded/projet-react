import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { ProductImage, QuantityControl, Spinner } from '../components/ui';
import { formatPrice } from '../utils/format';

export default function CartPage() {
  const { cart, loading, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  if (loading && !cart) return <Spinner />;
  const items = cart?.items || [];

  return (
    <main className="container page">
      <div className="page-title">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Retour">
          <ArrowLeft size={20} />
        </button>
        <h1>Mon panier</h1>
        <span className="muted">{cart?.count || 0} article(s)</span>
      </div>

      {items.length === 0 ? (
        <div className="card empty">
          <span className="empty__icon">
            <ShoppingBag size={42} />
          </span>
          <h2>Votre panier est vide</h2>
          <p className="muted">Ajoutez des produits pour commencer vos achats.</p>
          <Link to="/" className="btn btn--primary">
            Voir les produits
          </Link>
        </div>
      ) : (
        <div className="two-col">
          <div className="stack">
            {items.map(({ product, quantity }) => (
              <div key={product._id} className="line-item" data-testid="cart-item">
                <Link to={`/products/${product._id}`} className="line-item__img">
                  <ProductImage src={product.image} alt={product.name} />
                </Link>
                <div className="line-item__info">
                  <h3>{product.brand || product.name}</h3>
                  <p>{product.name}</p>
                  <strong>{formatPrice(product.price)}</strong>
                </div>
                <QuantityControl light value={quantity} max={product.stock} onChange={(q) => updateQuantity(product._id, q)} />
                <button className="icon-btn icon-btn--sm" aria-label={`Supprimer ${product.name}`} onClick={() => removeItem(product._id)}>
                  <Trash2 size={16} color="#e5484d" />
                </button>
              </div>
            ))}
          </div>

          <aside className="card">
            <h3 style={{ marginBottom: 12 }}>Récapitulatif</h3>
            <div className="summary-row">
              <span>Sous-total</span>
              <span>{formatPrice(cart!.subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Livraison</span>
              <span style={{ color: 'var(--success)', fontWeight: 600 }}>Offerte</span>
            </div>
            <div className="summary-row total">
              <span>Total</span>
              <span data-testid="cart-total">{formatPrice(cart!.subtotal)}</span>
            </div>
            <Link to="/checkout" className="btn btn--primary btn--block" style={{ marginTop: 18 }}>
              Passer la commande
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
