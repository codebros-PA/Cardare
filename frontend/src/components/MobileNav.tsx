import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingBag, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export const MobileNav: React.FC = () => {
  const { user } = useAuth();
  const { totalCount, openCart } = useCart();

  const accountPath = user ? (user.role === 'admin' ? '/admin' : '/minha-conta') : '/login';

  return (
    <nav className="mobile-nav" aria-label="Navegação inferior mobile">
      <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
        <span className="nav-icon">
          <Home size={20} />
        </span>
        <span>Início</span>
      </NavLink>

      <NavLink to="/catalogo" className={({ isActive }) => (isActive ? 'active' : '')}>
        <span className="nav-icon">
          <LayoutGrid size={20} />
        </span>
        <span>Catálogo</span>
      </NavLink>

      <button type="button" onClick={openCart} aria-label="Abrir carrinho">
        <span className="nav-icon" style={{ position: 'relative' }}>
          <ShoppingBag size={20} />
          {totalCount > 0 && <span className="mobile-cart-badge">{totalCount}</span>}
        </span>
        <span>Carrinho</span>
      </button>

      <NavLink to={accountPath} className={({ isActive }) => (isActive ? 'active' : '')}>
        <span className="nav-icon">
          <User size={20} />
        </span>
        <span>{user?.role === 'admin' ? 'Admin' : 'Conta'}</span>
      </NavLink>
    </nav>
  );
};
