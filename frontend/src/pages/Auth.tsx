import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = isLogin ? await login(form.email, form.password) : await register(form.name, form.email, form.password);
      navigate(from || (user.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const input = (key: keyof typeof form, label: string, type = 'text') => (
    <div className="field">
      <label htmlFor={key}>{label}</label>
      <input id={key} type={type} className="input" required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </div>
  );

  return (
    <main className="auth">
      <div className="auth__side">
        <Leaf size={84} />
        <h2>TECHLEAF</h2>
        <p style={{ maxWidth: 320, opacity: 0.9 }}>La tech qui vous ressemble — suivez vos commandes et retrouvez votre panier partout.</p>
      </div>
      <div className="auth__form">
        <form onSubmit={submit} className="stack">
          <h1>{isLogin ? 'Bon retour 👋' : 'Créer un compte'}</h1>
          <p className="muted">{isLogin ? 'Connectez-vous pour continuer.' : 'Quelques secondes suffisent.'}</p>
          {!isLogin && input('name', 'Nom')}
          {input('email', 'Email', 'email')}
          {input('password', 'Mot de passe', 'password')}
          {error && <div className="alert">{error}</div>}
          <button className="btn btn--primary btn--block" disabled={busy}>
            {busy ? '…' : isLogin ? 'Se connecter' : "S'inscrire"}
          </button>
          <p className="muted" style={{ textAlign: 'center' }}>
            {isLogin ? (
              <>
                Pas de compte ? <Link to="/register" style={{ color: 'var(--coral)', fontWeight: 600 }}>Inscription</Link>
              </>
            ) : (
              <>
                Déjà inscrit ? <Link to="/login" style={{ color: 'var(--coral)', fontWeight: 600 }}>Connexion</Link>
              </>
            )}
          </p>
        </form>
      </div>
    </main>
  );
}
