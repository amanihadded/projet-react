import { Link, NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, LogOut, Package, Store, ShoppingBag, Users } from 'lucide-react';
import { Logo } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const LINKS = [
  { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Produits', icon: Package },
  { to: '/admin/orders', label: 'Commandes', icon: ShoppingBag },
  { to: '/admin/users', label: 'Utilisateurs', icon: Users },
];

export default function AdminLayout() {
  const { logout } = useAuth();
  return (
    <div className="admin">
      <aside className="admin__side">
        <Link to="/admin">
          <Logo light />
        </Link>
        {LINKS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="admin__link">
            <Icon size={18} /> {label}
          </NavLink>
        ))}
        <div style={{ flex: 1 }} />
        <Link to="/" className="admin__link">
          <Store size={18} /> Voir la boutique
        </Link>
        <button className="admin__link" style={{ background: 'none', border: 0, cursor: 'pointer' }} onClick={logout}>
          <LogOut size={18} /> Déconnexion
        </button>
      </aside>
      <main className="admin__main">
        <Outlet />
      </main>
    </div>
  );
}
