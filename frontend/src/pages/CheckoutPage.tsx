import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, QrCode, CreditCard } from 'lucide-react';
import { api, formatBRL } from '../services/api';
import { StoreInfo } from '../types';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export const CheckoutPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { items, subtotalCents, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [fulfillment, setFulfillment] = useState<'pickup' | 'local_delivery' | 'national_shipping'>('pickup');
  const [address, setAddress] = useState({
    recipient_name: '',
    zip_code: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: 'Valparaíso de Goiás',
    state: 'GO',
  });
  const [customerNote, setCustomerNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'card_on_delivery'>('pix');
  const [shippingQuotes, setShippingQuotes] = useState<Array<{id:number;name:string;company?:string;price:string;delivery_time:number}>>([]);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<number | null>(null);

  useEffect(() => {
    api.getStoreInfo().then(setStoreInfo);
  }, []);

  useEffect(() => {
    if (user && !address.recipient_name) {
      setAddress((prev) => ({ ...prev, recipient_name: user.name }));
    }
  }, [user]);


  if (authLoading) {
    return <div className="wrap" style={{ padding: '40px 0' }}>Verificando sessão...</div>;
  }

  if (!user) {
    return (
      <div className="wrap auth-wrap">
        <div className="auth-card">
          <div className="eyebrow">Identificação</div>
          <h1>Entre para concluir seu pedido</h1>
          <p>
            Seu carrinho continuará salvo. Precisamos da sua conta para associar o pedido e permitir o acompanhamento.
          </p>
          <Link to="/login?redirect=/checkout" className="primary full-width" style={{ marginTop: 16 }}>
            Entrar ou criar conta →
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="wrap" style={{ padding: '40px 0' }}>
        <div className="empty-state">
          <strong>Nenhum item no carrinho</strong>
          <p>Adicione produtos antes de acessar o checkout.</p>
          <Link to="/catalogo" className="primary small-btn">
            Ir para o catálogo
          </Link>
        </div>
      </div>
    );
  }

  const shippingCents =
    fulfillment === 'pickup'
      ? 0
      : fulfillment === 'local_delivery'
      ? storeInfo?.local_delivery_fee_cents ?? 1500
      : storeInfo?.national_shipping_fee_cents ?? 2990;

  const chosenQuote = shippingQuotes.find((quote) => quote.id === selectedQuote);
  const effectiveShippingCents = fulfillment === 'national_shipping' && chosenQuote ? Math.round(Number(chosenQuote.price.replace(',', '.')) * 100) : shippingCents;
  const totalCents = subtotalCents + effectiveShippingCents;

  const handleShippingQuote = async () => {
    if (address.zip_code.replace(/\D/g, '').length !== 8) { showToast('Informe um CEP válido com 8 dígitos.'); return; }
    setQuoteLoading(true);
    try { const result = await api.quoteShipping(address.zip_code.replace(/\D/g, '')); setShippingQuotes(result.quotes); setSelectedQuote(result.quotes[0]?.id ?? null); if (!result.quotes.length) showToast('Nenhuma modalidade disponível para esse CEP.'); }
    catch (err: any) { showToast(err.message || 'Não foi possível calcular o frete.'); }
    finally { setQuoteLoading(false); }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const order = await api.createOrder({
        items: items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        fulfillment_type: fulfillment,
        shipping_address: fulfillment === 'pickup' ? undefined : address,
        customer_note: customerNote,
        shipping_service_id: selectedQuote,
      });
      await api.createManualPaymentIntent(order.order_code, paymentMethod);
      clearCart();
      navigate(`/pagamento/${order.order_code}`);
    } catch (err: any) {
      // O carrinho continua salvo se a criação do pedido ou da intenção falhar.
      showToast(err.message || 'Não foi possível concluir o pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="wrap" style={{ paddingBottom: 60 }}>
      <div className="page-head">
        <div className="eyebrow">Finalização do pedido</div>
        <h1>Checkout</h1>
        <p>Revise a entrega e escolha como deseja pagar. A loja confirma o recebimento manualmente.</p>
      </div>

      <form className="checkout-grid" onSubmit={handleCheckoutSubmit}>
        <div className="admin-card">
          <h3>1. Como deseja receber?</h3>

          <div className="fulfillment-options">
            <label className={`fulfillment-card ${fulfillment === 'pickup' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="fulfillment"
                checked={fulfillment === 'pickup'}
                onChange={() => setFulfillment('pickup')}
              />
              <div>
                <strong>Retirada na loja (Grátis)</strong>
                <small>{storeInfo?.address_line || 'Valparaíso de Goiás - GO'}</small>
              </div>
            </label>

            <label className={`fulfillment-card ${fulfillment === 'local_delivery' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="fulfillment"
                checked={fulfillment === 'local_delivery'}
                onChange={() => setFulfillment('local_delivery')}
              />
              <div>
                <strong>
                  Entrega Local ({formatBRL(storeInfo?.local_delivery_fee_cents ?? 1500)})
                </strong>
                <small>Valparaíso de Goiás e entorno</small>
              </div>
            </label>

            <label className={`fulfillment-card ${fulfillment === 'national_shipping' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="fulfillment"
                checked={fulfillment === 'national_shipping'}
                onChange={() => setFulfillment('national_shipping')}
              />
              <div>
                <strong>
                  Envio Nacional ({formatBRL(storeInfo?.national_shipping_fee_cents ?? 2990)})
                </strong>
                <small>Correios / Transportadora com código de rastreio</small>
              </div>
            </label>
          </div>

          {fulfillment !== 'pickup' && (
            <div className="admin-form-grid" style={{ marginTop: 14 }}>
              <label className="field full">
                <span>Nome do destinatário *</span>
                <input
                  required
                  value={address.recipient_name}
                  onChange={(e) => setAddress({ ...address, recipient_name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>CEP *</span>
                <input
                  required
                  inputMode="numeric"
                  placeholder="72870-000"
                  value={address.zip_code}
                  onChange={(e) => setAddress({ ...address, zip_code: e.target.value })}
                />
              </label>
              {fulfillment === 'national_shipping' && (
                <div className="field full">
                  <button type="button" className="secondary-btn" onClick={handleShippingQuote} disabled={quoteLoading}>
                    {quoteLoading ? 'Calculando PAC / SEDEX...' : 'Calcular frete com Melhor Envio'}
                  </button>
                  {shippingQuotes.map((quote) => (
                    <label key={quote.id} className={`fulfillment-card ${selectedQuote === quote.id ? 'selected' : ''}`} style={{ marginTop: 8 }}>
                      <input type="radio" name="shippingQuote" checked={selectedQuote === quote.id} onChange={() => setSelectedQuote(quote.id)} />
                      <span><strong>{quote.name} · {formatBRL(Math.round(Number(quote.price.replace(',', '.')) * 100))}</strong><small>{quote.company || 'Transportadora'} · {quote.delivery_time} dias úteis</small></span>
                    </label>
                  ))}
                </div>
              )}
              <label className="field">
                <span>Bairro *</span>
                <input
                  required
                  value={address.neighborhood}
                  onChange={(e) => setAddress({ ...address, neighborhood: e.target.value })}
                />
              </label>
              <label className="field full">
                <span>Rua / Avenida / Quadra *</span>
                <input
                  required
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Número / Lote *</span>
                <input
                  required
                  value={address.number}
                  onChange={(e) => setAddress({ ...address, number: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Complemento</span>
                <input
                  value={address.complement}
                  onChange={(e) => setAddress({ ...address, complement: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Cidade *</span>
                <input
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Estado (UF) *</span>
                <input
                  required
                  maxLength={2}
                  value={address.state}
                  onChange={(e) => setAddress({ ...address, state: e.target.value.toUpperCase() })}
                />
              </label>
            </div>
          )}

          <label className="field" style={{ marginTop: 14 }}>
            <span>Observações do pedido (opcional)</span>
            <textarea
              placeholder="Ex.: Horário preferido para retirada..."
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
            />
          </label>
        </div>

        <div className="admin-card">
          <h3>2. Resumo do pedido</h3>
          <div className="checkout-items-list">
            {items.map(({ product, quantity }) => (
              <div key={product.id} className="checkout-item-row">
                <span>
                  {quantity}× {product.name} ({product.condition})
                </span>
                <b>{formatBRL(product.effective_price_cents * quantity)}</b>
              </div>
            ))}
          </div>

          <div className="checkout-totals">
            <div>
              <span>Subtotal</span>
              <span>{formatBRL(subtotalCents)}</span>
            </div>
            <div>
              <span>Entrega / Retirada</span>
              <span>{effectiveShippingCents === 0 ? 'Grátis' : formatBRL(effectiveShippingCents)}</span>
            </div>
            <div className="grand-total">
              <span>Total</span>
              <span>{formatBRL(totalCents)}</span>
            </div>
          </div>

          <h3 style={{ marginTop: 18 }}>3. Forma de pagamento</h3>
          <div className="fulfillment-options">
            <label className={`fulfillment-card ${paymentMethod === 'pix' ? 'selected' : ''}`}>
              <input type="radio" name="paymentMethod" checked={paymentMethod === 'pix'} onChange={() => setPaymentMethod('pix')} />
              <div><strong><QrCode size={16} style={{ verticalAlign: 'middle' }} /> Pix</strong><small>Veja a chave Pix da loja e envie a referência após pagar.</small></div>
            </label>
            <label className={`fulfillment-card ${paymentMethod === 'card_on_delivery' ? 'selected' : ''}`}>
              <input type="radio" name="paymentMethod" checked={paymentMethod === 'card_on_delivery'} onChange={() => setPaymentMethod('card_on_delivery')} />
              <div><strong><CreditCard size={16} style={{ verticalAlign: 'middle' }} /> Cartão na entrega ou retirada</strong><small>Você paga com cartão na maquininha quando receber a carta ou buscar na loja. Nenhum dado do cartão é digitado no site.</small></div>
            </label>
          </div>
          <div className="role-note">
            <Lock size={14} style={{ verticalAlign: 'middle' }} /> No Pix, a loja confere o crédito no banco antes de aprovar. No cartão, o pagamento será feito presencialmente na maquininha, no momento da entrega ou retirada.
          </div>

          <button type="submit" className="primary full-width" disabled={submitting}>
            <ShieldCheck size={18} />
            {submitting ? 'Criando pedido...' : 'Criar pedido e ver instruções →'}
          </button>
        </div>
      </form>
    </div>
  );
};
