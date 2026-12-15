import React from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Product } from '../types';
import { formatBRL } from '../services/api';
import { useCart } from '../context/CartContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addItem } = useCart();
  const isOut = product.stock_qty <= 0;
  const hasPromo =
    product.promo_price_cents !== null && product.promo_price_cents < product.price_cents;

  return (
    <article className="product-card">
      <Link
        to={`/produto/${product.slug}`}
        className="product-visual"
        style={{ background: product.cover_gradient || 'linear-gradient(145deg,#eee8ff,#fff5a5)' }}
      >
        <span className="product-ribbon">
          {isOut ? 'Esgotado' : hasPromo ? 'Oferta' : product.tag || product.category_name}
        </span>

        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="product-real-img"
          />
        ) : (
          <div
            className="product-cover"
            style={{ background: product.cover_gradient || 'linear-gradient(145deg,#4932a5,#a993ed)' }}
          >
            <em>{product.glyph || '✦'}</em>
          </div>
        )}
      </Link>

      <div className="product-info">
        <div className="product-category">{product.category_name}</div>
        <Link to={`/produto/${product.slug}`}>
          <h3 className="product-name">{product.name}</h3>
        </Link>

        <div className="product-meta">
          {product.condition && <span>{product.condition}</span>}
          {product.language && product.language !== '—' && <span> · {product.language}</span>}
          {product.card_number && <span> · #{product.card_number}</span>}
        </div>

        <div className="product-stock-line">
          {isOut ? (
            <span className="stock-badge out">Indisponível</span>
          ) : product.stock_qty === 1 ? (
            <span className="stock-badge low">1 unidade disponível</span>
          ) : (
            <span className="stock-badge ok">{product.stock_qty} em estoque</span>
          )}
        </div>

        <div className="product-bottom">
          <div>
            {hasPromo && (
              <span className="product-old-price">{formatBRL(product.price_cents)}</span>
            )}
            <span className="product-price">{formatBRL(product.effective_price_cents)}</span>
          </div>

          <button
            type="button"
            className="add-to-cart"
            disabled={isOut}
            onClick={() => addItem(product, 1)}
            aria-label={isOut ? 'Produto esgotado' : `Adicionar ${product.name} ao carrinho`}
            title={isOut ? 'Produto esgotado' : 'Adicionar ao carrinho'}
          >
            <Plus size={20} />
          </button>
        </div>
      </div>
    </article>
  );
};
