import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BatteryCharging, Cpu, Heart, ShieldCheck, ShoppingCart, Truck } from 'lucide-react';
import { productsApi } from '../api/services';
import { errorMessage } from '../api/client';
import type { Product } from '../types';
import { ProductImage, QuantityControl, Spinner, Stars } from '../components/ui';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../hooks/useFavorites';
import { CATEGORY_LABELS, formatPrice } from '../utils/format';

const TABS = ['Description', 'Caractéristiques', 'Livraison', 'Avis'] as const;
const BADGES = [
  { icon: ShieldCheck, label: 'Garantie 2 ans' },
  { icon: Truck, label: 'Livré en Tunisie' },
  { icon: Cpu, label: 'Dernière génération' },
  { icon: BatteryCharging, label: 'Éco-énergie' },
];

export default function ProductDetails() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isFavorite, toggle } = useFavorites();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Description');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    productsApi
      .get(id)
      .then(setProduct)
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  if (error)
    return (
      <main className="container page">
        <div className="alert">{error}</div>
      </main>
    );
  if (!product) return <Spinner />;

  const fav = isFavorite(product._id);
  const soldOut = product.stock <= 0;

  const add = async () => {
    setAdding(true);
    await addToCart(product._id, qty);
    setAdding(false);
  };

  return (
    <main className="container page">
      <div className="details__top">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Retour">
          <ArrowLeft size={20} />
        </button>
        <h1>Détails</h1>
        <button className="icon-btn" onClick={() => toggle(product._id)} aria-label="Favori">
          <Heart size={20} color="#f07c7a" fill={fav ? '#f07c7a' : 'none'} />
        </button>
      </div>

      <div className="details">
        <div className="details__media">
          <div className="img-wrap">
            <ProductImage src={product.image} alt={product.name} />
          </div>
          <div className="dots">
            <i />
            <i />
            <i />
          </div>
        </div>

        <div>
          <div className="badges">
            {BADGES.map(({ icon: Icon, label }) => (
              <div key={label} className="badge">
                <span className="badge__icon">
                  <Icon size={22} />
                </span>
                {label}
              </div>
            ))}
          </div>

          <div className="pills" role="tablist">
            {TABS.map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} className={`pill${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>

          <div className="details__text">
            {tab === 'Description' && <p>{product.description}</p>}
            {tab === 'Caractéristiques' && (
              <ul>
                <li>Marque : {product.brand || '—'}</li>
                <li>Catégorie : {CATEGORY_LABELS[product.category]}</li>
                {product.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
            {tab === 'Livraison' && (
              <p>
                Livraison gratuite partout en Tunisie (24 gouvernorats) en 48 à 72h. Retour gratuit sous 15 jours. Garantie 2 ans.
              </p>
            )}
            {tab === 'Avis' && (
              <p>
                Note moyenne <strong>{product.rating.toFixed(1)}/5</strong> — les clients apprécient la qualité de fabrication et le rapport
                qualité/prix.
              </p>
            )}
          </div>

          <div className="buy-panel">
            <div className="row between">
              <div>
                <h2>{product.brand || product.name}</h2>
                <p style={{ opacity: 0.7 }}>{product.brand ? product.name : ''}</p>
              </div>
              <QuantityControl value={qty} onChange={setQty} max={Math.max(1, product.stock)} />
            </div>
            <div className="row between">
              <Stars value={product.rating} size={18} showValue />
              <span style={{ opacity: 0.7, fontSize: 13 }}>{soldOut ? 'Rupture de stock' : `${product.stock} en stock`}</span>
            </div>
            <div className="row">
              <span className="price-pill">{formatPrice(product.price * qty)}</span>
              <button className="btn btn--light grow" disabled={soldOut || adding} onClick={add}>
                Ajouter au panier
                <span className="icon-btn icon-btn--sm icon-btn--coral" aria-hidden>
                  <ShoppingCart size={15} />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
