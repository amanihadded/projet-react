import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { ArrowLeft, Lock } from 'lucide-react';
import { paymentsApi } from '../api/services';
import { errorMessage } from '../api/client';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ProductImage, Spinner } from '../components/ui';
import { GOUVERNORATS, formatPrice } from '../utils/format';
import type { ShippingInfo } from '../types';

const STRIPE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined;
const stripePromise = STRIPE_KEY ? loadStripe(STRIPE_KEY) : null;

const appearance = {
  theme: 'stripe' as const,
  variables: {
    colorPrimary: '#f07c7a',
    colorText: '#141414',
    borderRadius: '14px',
    fontFamily: 'Poppins, system-ui, sans-serif',
  },
};

interface Intent {
  clientSecret: string;
  orderId: string;
  amount: number;
  chargedAmount: number;
  chargedCurrency: string;
}

function PaymentForm({ orderId, amount, charged }: { orderId: string; amount: number; charged: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const { refresh } = useCart();
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  const pay = async (e: FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setPaying(true);
    setError('');
    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/confirmation/${orderId}` },
      redirect: 'if_required', // pas de redirection pour les cartes classiques
    });
    if (stripeError) {
      setError(stripeError.message || 'Le paiement a échoué');
      setPaying(false);
      return;
    }
    await refresh();
    navigate(`/confirmation/${orderId}`);
  };

  return (
    <form onSubmit={pay} className="stack">
      <div className="alert alert--info">
        Mode test : carte <strong>4242 4242 4242 4242</strong>, date future, CVC au choix.
        <br />
        Le paiement par carte internationale est débité en équivalent : <strong>{charged}</strong>.
      </div>
      <PaymentElement />
      {error && <div className="alert">{error}</div>}
      <button className="btn btn--primary btn--block" disabled={!stripe || paying}>
        <Lock size={16} /> {paying ? 'Paiement en cours…' : `Payer ${formatPrice(amount)}`}
      </button>
    </form>
  );
}

export default function Checkout() {
  const { cart, loading } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(user?.email || '');
  const [shipping, setShipping] = useState<ShippingInfo>({
    fullName: user?.name || '',
    phone: '',
    address: '',
    city: 'Tunis',
    postalCode: '',
    country: 'TN',
  });
  const [intent, setIntent] = useState<Intent | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const options = useMemo(() => (intent ? { clientSecret: intent.clientSecret, appearance } : undefined), [intent]);

  if (loading && !cart) return <Spinner />;
  if (!cart?.items.length && !intent)
    return (
      <main className="container page">
        <div className="card empty">
          <h2>Votre panier est vide</h2>
          <Link to="/" className="btn btn--primary">
            Retour à la boutique
          </Link>
        </div>
      </main>
    );

  const field = (key: keyof ShippingInfo, label: string, extra: Partial<JSX.IntrinsicElements['input']> = {}, full = false) => (
    <div className={`field${full ? ' full' : ''}`}>
      <label htmlFor={key}>{label}</label>
      <input
        id={key}
        className="input"
        required
        value={shipping[key] || ''}
        onChange={(e) => setShipping({ ...shipping, [key]: e.target.value })}
        disabled={!!intent}
        {...extra}
      />
    </div>
  );

  const submitShipping = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      setIntent(await paymentsApi.createIntent(email, shipping));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="container page">
      <div className="page-title">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Retour">
          <ArrowLeft size={20} />
        </button>
        <h1>Paiement</h1>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="steps">
            <span className="step done" />
            <span className={`step${intent ? ' done' : ''}`} />
          </div>
          <form onSubmit={submitShipping} className="stack">
            <h3>1. Livraison</h3>
            <div className="form-grid">
              <div className="field full">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" className="input" required value={email} disabled={!!intent} onChange={(e) => setEmail(e.target.value)} />
              </div>
              {field('fullName', 'Nom complet')}
              {field('phone', 'Téléphone', { type: 'tel', placeholder: '+216 XX XXX XXX', pattern: '(\\+216)?\\s?[2-9][0-9]([\\s.]?[0-9]){6}' })}
              {field('address', 'Adresse', { placeholder: 'Rue, numéro, cité…' }, true)}
              <div className="field">
                <label htmlFor="city">Gouvernorat</label>
                <select id="city" value={shipping.city} disabled={!!intent} onChange={(e) => setShipping({ ...shipping, city: e.target.value })}>
                  {GOUVERNORATS.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </div>
              {field('postalCode', 'Code postal', { inputMode: 'numeric', pattern: '[0-9]{4}', maxLength: 4, placeholder: '1000' })}
            </div>
            {error && <div className="alert">{error}</div>}
            {!intent && (
              <button className="btn btn--dark btn--block" disabled={submitting}>
                {submitting ? 'Préparation…' : 'Continuer vers le paiement'}
              </button>
            )}
          </form>

          {intent && (
            <div className="stack" style={{ marginTop: 26 }}>
              <h3>2. Carte bancaire</h3>
              {stripePromise && options ? (
                <Elements stripe={stripePromise} options={options}>
                  <PaymentForm
                    orderId={intent.orderId}
                    amount={intent.amount}
                    charged={formatPrice(intent.chargedAmount, intent.chargedCurrency)}
                  />
                </Elements>
              ) : (
                <div className="alert">Clé Stripe publique manquante (VITE_STRIPE_PUBLISHABLE_KEY).</div>
              )}
            </div>
          )}
        </div>

        <aside className="card stack">
          <h3>Votre commande</h3>
          {cart?.items.map(({ product, quantity }) => (
            <div key={product._id} className="row">
              <div className="thumb">
                <ProductImage src={product.image} alt={product.name} />
              </div>
              <div className="grow">
                <strong style={{ fontSize: 14 }}>{product.name}</strong>
                <p className="muted" style={{ fontSize: 13 }}>
                  Qté {quantity}
                </p>
              </div>
              <strong>{formatPrice(product.price * quantity)}</strong>
            </div>
          ))}
          <div className="summary-row total">
            <span>Total</span>
            <span>{formatPrice(intent?.amount ?? cart?.subtotal ?? 0)}</span>
          </div>
        </aside>
      </div>
    </main>
  );
}
