import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, User, Sun, Moon, Menu, X, Shield, LogOut } from 'lucide-react';
import { BrandSymbol } from './MascotSvg';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({ theme, onToggleTheme }) => {
  const { user, logout } = useAuth();
  const { totalCount, openCart } = useCart();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/catalogo?q=${encodeURIComponent(q)}` : '/catalogo');
    setMobileMenuOpen(false);
  };

  const accountHref = user ? (user.role === 'admin' ? '/admin' : '/minha-conta') : '/login';
  const handleLogout = () => { logout(); setMobileMenuOpen(false); navigate('/'); };

  return (
    <>
      <div className="topline">
        POKÉMON TCG <b>✦</b> COLECIONÁVEIS <b>✦</b> VALPARAÍSO DE GOIÁS &amp; ENVIO NACIONAL
      </div>
      <header className="site-header">
        <div className="wrap header-inner">
          <Link to="/" className="brand" onClick={() => setMobileMenuOpen(false)}>
            <span className="brand-symbol">
              <BrandSymbol />
            </span>
            <span>
              <span className="brand-word">CARDARE TCG SHOP</span>
              <span className="brand-sub">JOGOS E COLECIONÁVEIS</span>
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="Navegação principal">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
              Início
            </NavLink>
            <NavLink to="/catalogo" className={({ isActive }) => (isActive ? 'active' : '')}>
              Catálogo
            </NavLink>
            <NavLink to="/sobre" className={({ isActive }) => (isActive ? 'active' : '')}>
              Sobre a loja
            </NavLink>
            <NavLink to="/contato" className={({ isActive }) => (isActive ? 'active' : '')}>
              Contato e Como chegar
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>
                Painel Admin
              </NavLink>
            )}
          </nav>

          <div className="header-tools">
            <form className="search-pill" onSubmit={handleSearchSubmit}>
              <Search size={16} />
              <input
                type="search"
                aria-label="Buscar cartas e produtos"
                placeholder="Buscar cartas, coleções..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </form>

            <button
              type="button"
              className="tool-btn"
              onClick={onToggleTheme}
              aria-label="Alternar tema claro ou escuro"
              title="Alternar tema"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              type="button"
              className="tool-btn"
              onClick={openCart}
              aria-label="Abrir carrinho de compras"
            >
              <ShoppingBag size={18} />
              <span className="cart-dot">{totalCount}</span>
            </button>

            <Link to={accountHref} className="tool-btn" aria-label="Minha conta">
              {user?.role === 'admin' ? <Shield size={18} /> : <User size={18} />}
              <span className="tool-label">{user ? user.name.split(' ')[0] : 'Entrar'}</span>
            </Link>

            {user && (
              <button type="button" className="tool-btn header-logout" onClick={handleLogout} title="Sair da conta" aria-label="Sair da conta">
                <LogOut size={17} /><span className="tool-label">Sair</span>
              </button>
            )}

            <button
              type="button"
              className="tool-btn menu-toggle"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu institucional"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {/* Barra de busca mobile dedicada logo abaixo do cabeçalho (Seção 4.3) */}
        <div className="wrap mobile-search-strip">
          <form className="mobile-search-form" onSubmit={handleSearchSubmit}>
            <Search size={17} />
            <input
              type="search"
              placeholder="Buscar cartas, coleções e produtos"
              aria-label="Buscar cartas, coleções e produtos"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                className="clear-search-btn"
                onClick={() => setSearchTerm('')}
                aria-label="Limpar busca"
              >
                ×
              </button>
            )}
          </form>
        </div>

        {mobileMenuOpen && (
          <div className="wrap mobile-drawer-links">
            <Link to="/sobre" onClick={() => setMobileMenuOpen(false)}>
              Sobre a loja
            </Link>
            <Link to="/contato" onClick={() => setMobileMenuOpen(false)}>
              Contato e Como chegar
            </Link>
            <Link to="/entrega" onClick={() => setMobileMenuOpen(false)}>
              Entrega e Retirada
            </Link>
            <Link to="/trocas" onClick={() => setMobileMenuOpen(false)}>
              Trocas e Devoluções
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
                Painel Administrativo
              </Link>
            )}
            {user && <button type="button" className="mobile-logout" onClick={handleLogout}><LogOut size={16} /> Sair da conta</button>}
          </div>
        )}
      </header>
    </>
  );
};
