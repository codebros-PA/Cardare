import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatBRL } from '../services/api';

export const CartDrawer: React.FC = () => {
  const { items, isOpen, subtotalCents, closeCart, updateQty, removeItem } = useCart();
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleProceed = () => {
    closeCart();
    navigate('/checkout');
  };

  return (
    <div
      className="drawer-backdrop open"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCart();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Carrinho de compras"
    >
      <aside className="drawer">
        <div className="drawer-head">
          <h2>Seu carrinho</h2>
          <button type="button" className="round-btn" onClick={closeCart} aria-label="Fechar carrinho">
            <X size={20} />
          </button>
        </div>
        <p className="dark-note">Estoque e preços serão confirmados no servidor ao gerar o pedido.</p>

        <div className="cart-lines">
          {items.length === 0 ? (
            <div className="empty-state">
              <ShoppingBag size={32} style={{ margin: '0 auto' }} />
              <strong>Seu carrinho está vazio</strong>
              <p>Explore cartas avulsas, boosters e acessórios no catálogo.</p>
              <button
                type="button"
                className="primary small-btn"
                onClick={() => {
                  closeCart();
                  navigate('/catalogo');
                }}
              >
                Ver catálogo
              </button>
            </div>
          ) : (
            items.map(({ product, quantity }) => (
              <div key={product.id} className="cart-line">
                <div
                  className="cart-mini"
                  style={{ background: product.cover_gradient || 'var(--purple-3)' }}
                >
                  {product.image_url ? (
                    <img src={product.image_url} alt={product.name} />
                  ) : (
                    <span>{product.glyph || '✦'}</span>
                  )}
                </div>

                <div className="cart-line-info">
                  <strong>{product.name}</strong>
                  <small>
                    {product.condition} · {formatBRL(product.effective_price_cents)} un.
                  </small>
                  <div className="line-controls">
                    <button
                      type="button"
                      onClick={() => updateQty(product.id, -1)}
                      aria-label="Diminuir quantidade"
                    >
                      −
                    </button>
                    <span>{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(product.id, 1)}
                      disabled={quantity >= product.stock_qty}
                      aria-label="Aumentar quantidade"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="remove-line-btn"
                      onClick={() => removeItem(product.id)}
                      aria-label="Remover item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <b className="cart-line-total">
                  {formatBRL(product.effective_price_cents * quantity)}
                </b>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="cart-summary">
            <div className="cart-sub-row">
              <span>Subtotal</span>
              <span>{formatBRL(subtotalCents)}</span>
            </div>
            <div className="cart-total">
              <span>Total estimado</span>
              <span>{formatBRL(subtotalCents)}</span>
            </div>
            <button type="button" className="primary full-width" onClick={handleProceed}>
              Ir para finalização <ArrowRight size={17} />
            </button>
            <p className="dark-note" style={{ textAlign: 'center', marginTop: 8 }}>
              Opções de retirada grátis ou entrega na próxima tela.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};
