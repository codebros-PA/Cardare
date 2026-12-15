import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ShoppingBag, MessageCircle, Bell, ArrowLeft } from 'lucide-react';
import { api, formatBRL } from '../services/api';
import { Product } from '../types';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [interestLoading, setInterestLoading] = useState(false);

  const { addItem } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .getProduct(slug)
      .then((p) => {
        setProduct(p);
        setQty(1);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="wrap" style={{ padding: '40px 0' }}>Carregando produto...</div>;
  }

  if (!product) {
    return (
      <div className="wrap" style={{ padding: '40px 0' }}>
        <div className="empty-state">
          <strong>Produto não encontrado</strong>
          <p>Este item pode ter sido arquivado ou o link está incorreto.</p>
          <Link to="/catalogo" className="primary small-btn">
            Voltar ao catálogo
          </Link>
        </div>
      </div>
    );
  }

  const isOut = product.stock_qty <= 0;

  // Dados estruturados JSON-LD Product & Offer (Seção 13.1)
  const jsonLd = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.description,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BRL',
      price: (product.effective_price_cents / 100).toFixed(2),
      availability: isOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    },
  };

  const handleInterest = async () => {
    if (!user) {
      showToast('Faça login para registrar interesse neste produto.');
      navigate(`/login?redirect=/produto/${product.slug}`);
      return;
    }
    setInterestLoading(true);
    try {
      const res = await api.registerInterest(product.id);
      showToast(res.message);
    } catch (err: any) {
      showToast(err.message || 'Erro ao registrar interesse.');
    } finally {
      setInterestLoading(false);
    }
  };

  const handleAskProduct = () => {
    if (!user) {
      navigate(`/login?redirect=/produto/${product.slug}`);
      return;
    }
    navigate(`/minha-conta?tab=chat&productId=${product.id}&subject=${encodeURIComponent(`Dúvida: ${product.name}`)}`);
  };

  return (
    <div className="wrap">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      <div className="breadcrumbs">
        <Link to="/catalogo">
          <ArrowLeft size={14} style={{ verticalAlign: 'middle' }} /> Catálogo
        </Link>{' '}
        / <span>{product.category_name}</span> / <b>{product.name}</b>
      </div>

      <div className="product-detail">
        <div
          className="detail-visual"
          style={{ background: product.cover_gradient || 'linear-gradient(145deg,#eee8ff,#fff5a5)' }}
        >
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="detail-real-img" />
          ) : (
            <div
              className="detail-cover"
              style={{ background: product.cover_gradient || 'linear-gradient(145deg,#4b37a5,#a78ff0)' }}
            >
              {product.glyph || '✦'}
            </div>
          )}
        </div>

        <div className="detail-copy">
          <div className="eyebrow">
            {product.category_name} • {product.game_name}
          </div>
          <h1>{product.name}</h1>

          {/* Condição e idioma em destaque ANTES do CTA (Seção 5.4) */}
          <div className="detail-highlights">
            <span className="pill-highlight">Condição: {product.condition || 'Conferido'}</span>
            {product.language && product.language !== '—' && (
              <span className="pill-highlight">Idioma: {product.language}</span>
            )}
            {product.finish && <span className="pill-highlight">Acabamento: {product.finish}</span>}
          </div>

          <div className={isOut ? 'stock-out-label' : 'stock-ok'}>
            {isOut
              ? '● Esgotado no momento'
              : product.stock_qty === 1
              ? '● 1 unidade disponível'
              : `● ${product.stock_qty} unidades disponíveis`}
          </div>

          <div className="detail-price">
            {product.promo_price_cents && product.promo_price_cents < product.price_cents && (
              <small className="detail-old-price">{formatBRL(product.price_cents)}</small>
            )}
            <span>{formatBRL(product.effective_price_cents)}</span>
          </div>

          <p className="detail-description">{product.description}</p>

          {product.condition_notes && (
            <div className="role-note">
              <strong>Observação sobre estado físico:</strong> {product.condition_notes}
            </div>
          )}

          <div className="spec-list">
            <div className="spec">
              <small>Coleção / Expansão</small>
              <strong>{product.set_name || '—'}</strong>
            </div>
            <div className="spec">
              <small>Número / Raridade</small>
              <strong>
                {[product.card_number, product.rarity].filter(Boolean).join(' · ') || '—'}
              </strong>
            </div>
            <div className="spec">
              <small>Código SKU</small>
              <strong>{product.sku}</strong>
            </div>
            <div className="spec">
              <small>Retirada / Envio</small>
              <strong>Valparaíso-GO ou Frete</strong>
            </div>
          </div>

          {!isOut ? (
            <>
              <div className="qty-control">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Diminuir quantidade"
                >
                  −
                </button>
                <strong>{qty}</strong>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock_qty, q + 1))}
                  aria-label="Aumentar quantidade"
                >
                  +
                </button>
                <small className="muted">Quantidade (máx. {product.stock_qty})</small>
              </div>

              <div className="detail-actions">
                <button
                  type="button"
                  className="primary"
                  onClick={() => addItem(product, qty)}
                >
                  <ShoppingBag size={18} /> Adicionar ao carrinho
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={handleAskProduct}
                  title="Perguntar sobre este produto"
                >
                  <MessageCircle size={18} /> Perguntar
                </button>
              </div>
            </>
          ) : (
            <div className="detail-actions">
              <button
                type="button"
                className="secondary"
                disabled={interestLoading}
                onClick={handleInterest}
              >
                <Bell size={18} /> {interestLoading ? 'Registrando...' : 'Tenho interesse'}
              </button>
              <button type="button" className="ghost" onClick={handleAskProduct}>
                <MessageCircle size={18} /> Consultar reposição
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
