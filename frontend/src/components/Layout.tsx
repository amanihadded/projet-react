import { useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import { Heart, Home, LayoutDashboard, LogOut, Package, Search, ShoppingCart, User } from 'lucide-react';
import { Logo } from './ui';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

function Header() {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('search') || '');
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate(q.trim() ? `/?search=${encodeURIComponent(q.trim())}` : '/');
  };

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" aria-label="Accueil">
          <Logo />
        </Link>
        <form className="search" onSubmit={submit} role="search">
          <input placeholder="Rechercher un produit…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
          <button className="icon-btn icon-btn--sm search__btn" aria-label="Lancer la recherche">
            <Search size={16} />
          </button>
        </form>
        {user ? (
          <div className="row">
            {user.role === 'admin' && (
              <Link to="/admin" className="btn btn--dark btn--sm">
                <LayoutDashboard size={16} /> Admin
              </Link>
            )}
            <span className="avatar" title={user.email}>
              {user.name[0]?.toUpperCase()}
            </span>
            <button className="icon-btn icon-btn--sm" onClick={logout} aria-label="Se déconnecter">
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <Link to="/login" className="btn btn--primary btn--sm">
            Connexion
          </Link>
        )}
      </div>
    </header>
  );
}

function Dock() {
  const { cart } = useCart();
  const { user } = useAuth();
  const links = [
    { to: '/', icon: Home, label: 'Accueil', end: true },
    { to: '/cart', icon: ShoppingCart, label: 'Panier', badge: cart?.count },
    { to: '/favorites', icon: Heart, label: 'Favoris' },
    { to: '/orders', icon: Package, label: 'Commandes' },
    { to: user ? '/account' : '/login', icon: User, label: 'Compte' },
  ];
  return (
    <nav className="dock" aria-label="Navigation principale">
      {links.map(({ to, icon: Icon, label, end, badge }) => (
        <NavLink key={label} to={to} end={end} className="dock__link" aria-label={label} title={label}>
          <Icon size={20} />
          {!!badge && <span className="dock__badge">{badge}</span>}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Layout() {
  return (
    <>
      <Header />
      <Outlet />
      <Dock />
    </>
  );
}
