import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  MessageSquare,
  Bell,
  Settings,
  Plus,
  Search,
  Sparkles,
  Send,
  Archive,
  Wallet,
  CheckCircle2,
  XCircle,
  Link as LinkIcon,
} from 'lucide-react';
import { api, formatBRL } from '../services/api';
import { Category, Conversation, Order, Product, StoreInfo, ManualPayment, ManualPaymentSettings } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BrandSymbol } from '../components/MascotSvg';

type AdminTab = 'overview' | 'products' | 'orders' | 'payments' | 'customers' | 'messages' | 'interests' | 'settings';

export const AdminPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [inbox, setInbox] = useState<Conversation[]>([]);
  const [interests, setInterests] = useState<any[]>([]);
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [manualReview, setManualReview] = useState<ManualPayment[]>([]);
  const [manualSettings, setManualSettings] = useState<ManualPaymentSettings>({ pix_key: '', pix_key_type: 'Chave aleatória', beneficiary_name: '', bank_name: '', pix_instructions: '' });
  const [linkOrderCode, setLinkOrderCode] = useState('');
  const [paymentLinkUrl, setPaymentLinkUrl] = useState('');
  const [paymentLinkMessage, setPaymentLinkMessage] = useState('Segue o link para pagamento do seu pedido.');
  const [reviewingPaymentId, setReviewingPaymentId] = useState<number | null>(null);

  // Modal de Produto + Busca TCGdex
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [tcgdexQuery, setTcgdexQuery] = useState('');
  const [tcgdexResults, setTcgdexResults] = useState<any[]>([]);
  const [tcgdexSearching, setTcgdexSearching] = useState(false);

  const [formState, setFormState] = useState({
    sku: '',
    name: '',
    category_id: 1,
    price_reais: '25.00',
    promo_reais: '',
    stock_qty: 1,
    status: 'published' as 'draft' | 'published' | 'paused' | 'archived',
    featured: false,
    tag: '',
    card_number: '',
    set_name: '',
    rarity: '',
    condition: 'Near Mint',
    language: 'Português',
    finish: 'Normal',
    condition_notes: '',
    external_tcgdex_id: '',
    image_url: '',
    glyph: '✦',
  });

  // Chat admin
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');

  // Gestão de pedido
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderNextStatus, setOrderNextStatus] = useState('');
  const [orderTracking, setOrderTracking] = useState('');

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) {
      showToast('Acesso restrito a administradores.');
      navigate('/login');
    }
  }, [authLoading, user, navigate]);

  const loadAll = async () => {
    try {
      const [ov, prods, cats, ords, custs, msgs, ints, st, reviewRows, paymentSettings] = await Promise.all([
        api.adminOverview(),
        api.adminProducts(),
        api.getCategories(),
        api.adminOrders(),
        api.adminCustomers(),
        api.adminInbox(),
        api.adminInterestRequests(),
        api.getStoreInfo(),
        api.adminManualPaymentReview(),
        api.getManualPaymentSettings(),
      ]);
      setOverview(ov);
      setProducts(prods);
      setCategories(cats);
      setOrders(ords);
      setCustomers(custs);
      setInbox(msgs);
      setInterests(ints);
      setStoreInfo(st);
      setManualReview(reviewRows);
      setManualSettings(paymentSettings);
      if (msgs.length > 0 && !activeConvId) {
        setActiveConvId(msgs[0].id);
      }
    } catch (err: any) {
      showToast(err.message || 'Erro ao carregar painel.');
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user]);

  if (authLoading || !user || user.role !== 'admin') {
    return <div className="wrap" style={{ padding: '40px 0' }}>Verificando permissões...</div>;
  }

  const openNewProduct = () => {
    setEditingProduct(null);
    setTcgdexResults([]);
    setTcgdexQuery('');
    setFormState({
      sku: `PKM-${Date.now().toString().slice(-6)}`,
      name: '',
      category_id: categories[0]?.id || 1,
      price_reais: '25.00',
      promo_reais: '',
      stock_qty: 1,
      status: 'published',
      featured: false,
      tag: '',
      card_number: '',
      set_name: '',
      rarity: '',
      condition: 'Near Mint',
      language: 'Português',
      finish: 'Normal',
      condition_notes: '',
      external_tcgdex_id: '',
      image_url: '',
      glyph: '✦',
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setTcgdexResults([]);
    setFormState({
      sku: p.sku,
      name: p.name,
      category_id: p.category_id,
      price_reais: (p.price_cents / 100).toFixed(2),
      promo_reais: p.promo_price_cents ? (p.promo_price_cents / 100).toFixed(2) : '',
      stock_qty: p.stock_qty,
      status: p.status,
      featured: p.featured,
      tag: p.tag,
      card_number: p.card_number,
      set_name: p.set_name,
      rarity: p.rarity,
      condition: p.condition,
      language: p.language,
      finish: p.finish,
      condition_notes: p.condition_notes,
      external_tcgdex_id: '',
      image_url: p.image_url,
      glyph: p.glyph,
    });
    setProductModalOpen(true);
  };

  const handleTcgdexLookup = async () => {
    if (tcgdexQuery.trim().length < 2) return;
    setTcgdexSearching(true);
    try {
      const res = await api.adminSearchTcgdex(tcgdexQuery);
      setTcgdexResults(res.results);
      if (res.results.length === 0) {
        showToast('Nenhuma carta encontrada na TCGdex para esse termo.');
      }
    } catch {
      showToast('TCGdex indisponível no momento. Preencha manualmente.');
    } finally {
      setTcgdexSearching(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const price_cents = Math.round(parseFloat(formState.price_reais.replace(',', '.')) * 100);
    const promo_price_cents = formState.promo_reais
      ? Math.round(parseFloat(formState.promo_reais.replace(',', '.')) * 100)
      : null;

    const payload = {
      sku: formState.sku,
      name: formState.name,
      category_id: Number(formState.category_id),
      game_id: 1,
      price_cents,
      promo_price_cents,
      stock_qty: Number(formState.stock_qty),
      status: formState.status,
      featured: formState.featured,
      tag: formState.tag,
      card_number: formState.card_number,
      set_name: formState.set_name,
      rarity: formState.rarity,
      condition: formState.condition,
      language: formState.language,
      finish: formState.finish,
      condition_notes: formState.condition_notes,
      external_tcgdex_id: formState.external_tcgdex_id,
      image_url: formState.image_url,
      glyph: formState.glyph,
    };

    try {
      if (editingProduct) {
        await api.adminUpdateProduct(editingProduct.id, payload);
        showToast('Produto atualizado com sucesso!');
      } else {
        await api.adminCreateProduct(payload);
        showToast('Produto cadastrado no catálogo!');
      }
      setProductModalOpen(false);
      loadAll();
    } catch (err: any) {
      showToast(err.message || 'Erro ao salvar produto.');
    }
  };

  const handleArchiveProduct = async (p: Product) => {
    if (!window.confirm(`Arquivar "${p.name}"? Ele sairá da vitrine mas o histórico de pedidos será preservado.`)) {
      return;
    }
    await api.adminArchiveProduct(p.id);
    showToast('Produto arquivado.');
    loadAll();
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      await api.adminUpdateOrder(selectedOrder.order_code, {
        order_status: orderNextStatus,
        tracking_code: orderTracking,
      });
      showToast('Status operacional do pedido atualizado!');
      setSelectedOrder(null);
      loadAll();
    } catch (err: any) {
      showToast(err.message || 'Erro ao atualizar pedido.');
    }
  };

  const handleAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !replyText.trim()) return;
    try {
      const updated = await api.sendMessage(activeConvId, replyText.trim());
      setInbox((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setReplyText('');
    } catch (err: any) {
      showToast(err.message || 'Erro ao responder.');
    }
  };

  const activeConv = inbox.find((c) => c.id === activeConvId) || null;

  return (
    <div className="wrap">
      <div className="admin-intro">
        <div className="eyebrow">Gestão da loja · RBAC Protegido</div>
        <h1>Painel Administrativo</h1>
        <p>Controle catálogo, estoque, conferência manual de pagamentos e atendimento ao cliente.</p>
      </div>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="admin-brand">
            <span className="brand-symbol">
              <BrandSymbol />
            </span>
            <span>
              <strong>CARDARE ADMIN</strong>
              <small>OPERAÇÃO DA LOJA</small>
            </span>
          </div>

          <button type="button" className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}>
            <LayoutDashboard size={15} /> Visão geral
          </button>
          <button type="button" className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>
            <Package size={15} /> Produtos ({products.length})
          </button>
          <button type="button" className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>
            <ShoppingBag size={15} /> Pedidos ({orders.length})
          </button>
          <button type="button" className={tab === 'payments' ? 'active' : ''} onClick={() => setTab('payments')}>
            <Wallet size={15} /> Pagamentos ({manualReview.length})
          </button>
          <button type="button" className={tab === 'messages' ? 'active' : ''} onClick={() => setTab('messages')}>
            <MessageSquare size={15} /> Chat ({overview?.unread_messages || 0})
          </button>
          <button type="button" className={tab === 'interests' ? 'active' : ''} onClick={() => setTab('interests')}>
            <Bell size={15} /> Interesses ({overview?.open_interest_requests || 0})
          </button>
          <button type="button" className={tab === 'customers' ? 'active' : ''} onClick={() => setTab('customers')}>
            <Users size={15} /> Clientes ({customers.length})
          </button>
          <button type="button" className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}>
            <Settings size={15} /> Dados da Loja
          </button>
        </aside>

        <div className="admin-main">
          {tab === 'overview' && overview && (
            <>
              <div className="admin-topbar">
                <div>
                  <h2>Resumo operacional</h2>
                  <p>Indicadores em tempo real do banco de dados.</p>
                </div>
                <button type="button" className="primary small-btn" onClick={openNewProduct}>
                  <Plus size={16} /> Novo produto
                </button>
              </div>

              <div className="admin-kpis">
                <div className="kpi">
                  <small>Pedidos pagos</small>
                  <strong>{formatBRL(overview.paid_revenue_cents)}</strong>
                  <em>Confirmados pelo provedor</em>
                </div>
                <div className="kpi">
                  <small>Pedidos em aberto</small>
                  <strong>{overview.pending_orders}</strong>
                  <em>Total: {overview.total_orders} pedidos</em>
                </div>
                <div className="kpi">
                  <small>Estoque baixo (≤3)</small>
                  <strong>{overview.low_stock_count}</strong>
                  <em>De {overview.active_products} itens ativos</em>
                </div>
                <div className="kpi">
                  <small>Mensagens / Interesses</small>
                  <strong>
                    {overview.unread_messages} / {overview.open_interest_requests}
                  </strong>
                  <em>Aguardando atenção</em>
                </div>
              </div>
            </>
          )}

          {tab === 'products' && (
            <>
              <div className="admin-topbar">
                <div>
                  <h2>Produtos e Estoque</h2>
                  <p>Edite preços, quantidades ou arquive itens mantendo histórico.</p>
                </div>
                <button type="button" className="primary small-btn" onClick={openNewProduct}>
                  <Plus size={16} /> Cadastrar produto
                </button>
              </div>

              {/* Cards responsivos no mobile + tabela no desktop (Seção 4.7) */}
              <div className="admin-mobile-cards">
                {products.map((p) => (
                  <div key={p.id} className="admin-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <div>
                        <strong>{p.name}</strong>
                        <small className="muted" style={{ display: 'block' }}>
                          SKU: {p.sku} · {p.category_name} · {p.condition}
                        </small>
                      </div>
                      <span className={`status ${p.stock_qty <= 3 ? 'pending' : 'paid'}`}>
                        {p.stock_qty} un.
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                      <b>{formatBRL(p.effective_price_cents)}</b>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="ghost small-btn" onClick={() => openEditProduct(p)}>
                          Editar
                        </button>
                        {p.status !== 'archived' && (
                          <button type="button" className="danger-btn small-btn" onClick={() => handleArchiveProduct(p)}>
                            <Archive size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'orders' && (
            <>
              <div className="admin-topbar">
                <div>
                  <h2>Pedidos</h2>
                  <p>O status financeiro só é aprovado após conferência manual em Admin &gt; Pagamentos.</p>
                </div>
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                {orders.map((o) => (
                  <div key={o.id} className="admin-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <strong>{o.order_code}</strong> — {o.customer_name} ({o.customer_email})
                        <small className="muted" style={{ display: 'block' }}>
                          {new Date(o.created_at).toLocaleString('pt-BR')} · Modalidade: {o.fulfillment_type}
                        </small>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span className={`status ${o.payment_status === 'approved' ? 'paid' : 'pending'}`}>
                          Pgto: {o.payment_status}
                        </span>
                        <span className="status shipped">Pedido: {o.order_status}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                      <b>Total: {formatBRL(o.total_cents)}</b>
                      <button
                        type="button"
                        className="ghost small-btn"
                        onClick={() => {
                          setSelectedOrder(o);
                          setOrderNextStatus(o.order_status);
                          setOrderTracking(o.tracking_code || '');
                        }}
                      >
                        Gerenciar etapa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'messages' && (
            <div className="inbox-layout">
              <aside className="inbox-list">
                <h3>Conversas ({inbox.length})</h3>
                {inbox.map((c) => (
                  <div
                    key={c.id}
                    className={`inbox-item ${c.id === activeConvId ? 'active' : ''}`}
                    onClick={() => setActiveConvId(c.id)}
                  >
                    <strong>
                      {c.customer_name} {c.unread_by_admin > 0 ? `(${c.unread_by_admin})` : ''}
                    </strong>
                    <small>{c.subject}</small>
                  </div>
                ))}
              </aside>
              <div className="inbox-detail">
                <div className="inbox-detail-head">
                  {activeConv ? `${activeConv.customer_name} · ${activeConv.subject}` : 'Selecione uma conversa'}
                </div>
                <div className="inbox-messages">
                  {activeConv?.messages?.map((m) => (
                    <div key={m.id} className={`message ${m.sender_role === 'admin' ? 'mine' : ''}`}>
                      {m.body}
                    </div>
                  ))}
                </div>
                {activeConv && (
                  <form className="inbox-compose" onSubmit={handleAdminReply}>
                    <input
                      placeholder="Responder ao cliente..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                    />
                    <button type="submit" className="primary small-btn">
                      <Send size={14} /> Enviar
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div style={{ display: 'grid', gap: 14 }}>
              <div className="admin-topbar">
                <div>
                  <h2>Conferência de pagamentos</h2>
                  <p>Somente a confirmação do recebimento no banco permite aprovar o pedido.</p>
                </div>
                <span className="status pending">{manualReview.length} aguardando</span>
              </div>

              <form className="admin-card" onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await api.adminUpdateManualPaymentSettings(manualSettings);
                  showToast('Dados de Pix atualizados.');
                } catch (err: any) { showToast(err.message || 'Não foi possível salvar os dados de Pix.'); }
              }}>
                <div className="admin-card-head"><h3>Dados para receber Pix</h3><small>Exibidos ao cliente no checkout</small></div>
                <div className="admin-form-grid">
                  <label className="field"><span>Tipo de chave</span><select value={manualSettings.pix_key_type} onChange={(e) => setManualSettings({ ...manualSettings, pix_key_type: e.target.value })}><option>Chave aleatória</option><option>CPF</option><option>CNPJ</option><option>E-mail</option><option>Telefone</option></select></label>
                  <label className="field"><span>Chave Pix</span><input value={manualSettings.pix_key} onChange={(e) => setManualSettings({ ...manualSettings, pix_key: e.target.value })} placeholder="Informe a chave oficial" /></label>
                  <label className="field"><span>Nome do recebedor</span><input value={manualSettings.beneficiary_name} onChange={(e) => setManualSettings({ ...manualSettings, beneficiary_name: e.target.value })} /></label>
                  <label className="field"><span>Banco / instituição</span><input value={manualSettings.bank_name} onChange={(e) => setManualSettings({ ...manualSettings, bank_name: e.target.value })} /></label>
                  <label className="field full"><span>Instruções para o cliente</span><textarea value={manualSettings.pix_instructions} onChange={(e) => setManualSettings({ ...manualSettings, pix_instructions: e.target.value })} /></label>
                </div>
                <button className="primary small-btn" type="submit">Salvar dados de Pix</button>
              </form>

              <form className="admin-card" onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await api.adminCreateManualPaymentLink({ order_code: linkOrderCode, external_url: paymentLinkUrl, message: paymentLinkMessage });
                  showToast('Link enviado no chat do pedido.');
                  setPaymentLinkUrl('');
                  loadAll();
                } catch (err: any) { showToast(err.message || 'Não foi possível enviar o link.'); }
              }}>
                <div className="admin-card-head"><h3>Gerar / enviar link de pagamento</h3><small>Link criado no serviço escolhido pela loja</small></div>
                <p className="dark-note">Gere o link diretamente no banco, maquininha ou serviço de sua preferência e cole aqui. O site não chama API de gateway nem cobra tarifa de integração.</p>
                <label className="field"><span>Pedido</span><select required value={linkOrderCode} onChange={(e) => setLinkOrderCode(e.target.value)}><option value="">Selecione um pedido em aberto</option>{orders.filter((o) => o.payment_status !== 'approved' && o.order_status !== 'cancelled').map((o) => <option key={o.id} value={o.order_code}>{o.order_code} · {o.customer_name} · {formatBRL(o.total_cents)}</option>)}</select></label>
                <label className="field"><span>URL HTTPS do link</span><input type="url" required value={paymentLinkUrl} onChange={(e) => setPaymentLinkUrl(e.target.value)} placeholder="https://..." /></label>
                <label className="field"><span>Mensagem no chat</span><textarea value={paymentLinkMessage} onChange={(e) => setPaymentLinkMessage(e.target.value)} /></label>
                <button className="primary small-btn" type="submit" disabled={!linkOrderCode || !paymentLinkUrl}><LinkIcon size={14} /> Enviar link ao cliente</button>
              </form>

              <div className="admin-card">
                <div className="admin-card-head"><h3>Comprovantes aguardando conferência</h3><small>Confira no extrato da conta da loja</small></div>
                {manualReview.length === 0 ? <div className="empty-state">Nenhuma confirmação pendente de análise.</div> : manualReview.map((p) => (
                  <div key={p.id} className="admin-card" style={{ marginBottom: 10, background: 'var(--bg)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div><b>{p.order_code}</b><small className="muted" style={{ display: 'block' }}>{p.customer_name} · {p.customer_email}</small></div>
                      <span className="status pending">Aguardando conferência</span>
                    </div>
                    <p style={{ fontSize: 12, marginBottom: 4 }}>Valor informado: <b>{formatBRL(p.amount_cents)}</b> · Total esperado: <b>{formatBRL(p.order_total_cents || 0)}</b></p>
                    <p className="dark-note">Referência: <b>{p.proof_reference}</b><br />Observação: {p.customer_note || '—'}</p>
                    <label className="field"><span>Nota interna da conferência (opcional)</span><input id={`review-note-${p.id}`} placeholder="Ex.: crédito localizado no extrato" /></label>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button type="button" className="primary small-btn" disabled={reviewingPaymentId === p.id} onClick={async () => {
                        const note = (document.getElementById(`review-note-${p.id}`) as HTMLInputElement)?.value || '';
                        if (!window.confirm(`Você conferiu no banco que ${formatBRL(p.amount_cents)} entrou na conta da loja para o pedido ${p.order_code}?`)) return;
                        setReviewingPaymentId(p.id);
                        try { await api.adminReviewManualPayment(p.id, true, note); showToast('Pagamento confirmado e estoque efetivado.'); loadAll(); }
                        catch (err: any) { showToast(err.message || 'Não foi possível aprovar.'); }
                        finally { setReviewingPaymentId(null); }
                      }}><CheckCircle2 size={14} /> Confirmar recebimento</button>
                      <button type="button" className="danger-btn small-btn" disabled={reviewingPaymentId === p.id} onClick={async () => {
                        const note = (document.getElementById(`review-note-${p.id}`) as HTMLInputElement)?.value || '';
                        if (!window.confirm('Não localizou esse recebimento no banco? Rejeitar a confirmação enviada pelo cliente?')) return;
                        setReviewingPaymentId(p.id);
                        try { await api.adminReviewManualPayment(p.id, false, note); showToast('Comprovante rejeitado. O pedido continua aguardando pagamento.'); loadAll(); }
                        catch (err: any) { showToast(err.message || 'Não foi possível rejeitar.'); }
                        finally { setReviewingPaymentId(null); }
                      }}><XCircle size={14} /> Não localizado</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'interests' && (
            <div style={{ display: 'grid', gap: 10 }}>
              {interests.length === 0 ? (
                <div className="empty-state">Nenhuma solicitação de interesse registrada ainda.</div>
              ) : (
                interests.map((req) => (
                  <div key={req.id} className="admin-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div>
                        <strong>{req.product_name}</strong> ({req.product_sku})
                        <small className="muted" style={{ display: 'block' }}>
                          Cliente: {req.customer_name} ({req.customer_email})
                        </small>
                      </div>
                      {req.status === 'open' ? (
                        <button
                          type="button"
                          className="primary small-btn"
                          onClick={async () => {
                            await api.adminResolveInterest(req.id, 'resolved');
                            showToast('Solicitação marcada como atendida.');
                            loadAll();
                          }}
                        >
                          Marcar atendida
                        </button>
                      ) : (
                        <span className="status paid">Atendida</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'customers' && (
            <div style={{ display: 'grid', gap: 10 }}>
              {customers.map((c) => (
                <div key={c.id} className="admin-card">
                  <strong>{c.name}</strong> · <small className="muted">{c.email}</small>
                  <div style={{ fontSize: 12, marginTop: 6 }}>
                    Papel: <b>{c.role}</b> · Pedidos: <b>{c.orders_count}</b> · Total pago:{' '}
                    <b>{formatBRL(c.total_spent_cents)}</b>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'settings' && storeInfo && (
            <form
              className="admin-card"
              onSubmit={async (e) => {
                e.preventDefault();
                await api.adminUpdateStoreSettings(storeInfo);
                showToast('Configurações da loja atualizadas!');
              }}
            >
              <h3>Dados Comerciais e Entrega (Editáveis)</h3>
              <p className="dark-note">
                Preencha os campos pendentes confirmados com o proprietário (Seção 18).
              </p>
              <div className="admin-form-grid">
                <label className="field">
                  <span>Nome da Loja</span>
                  <input
                    value={storeInfo.store_name}
                    onChange={(e) => setStoreInfo({ ...storeInfo, store_name: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>CNPJ</span>
                  <input
                    value={storeInfo.cnpj}
                    onChange={(e) => setStoreInfo({ ...storeInfo, cnpj: e.target.value })}
                  />
                </label>
                <label className="field full">
                  <span>Razão Social</span>
                  <input
                    value={storeInfo.legal_name}
                    onChange={(e) => setStoreInfo({ ...storeInfo, legal_name: e.target.value })}
                  />
                </label>
                <label className="field full">
                  <span>Endereço Completo</span>
                  <input
                    value={storeInfo.address_line}
                    onChange={(e) => setStoreInfo({ ...storeInfo, address_line: e.target.value })}
                  />
                </label>
                <label className="field full">
                  <span>Instruções de Acesso (Andar, Sala, Referência)</span>
                  <textarea
                    value={storeInfo.access_instructions}
                    onChange={(e) => setStoreInfo({ ...storeInfo, access_instructions: e.target.value })}
                  />
                </label>
                <label className="field full">
                  <span>Horário de Funcionamento</span>
                  <input
                    value={storeInfo.opening_hours}
                    onChange={(e) => setStoreInfo({ ...storeInfo, opening_hours: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Frete Local (centavos)</span>
                  <input
                    type="number"
                    value={storeInfo.local_delivery_fee_cents}
                    onChange={(e) =>
                      setStoreInfo({ ...storeInfo, local_delivery_fee_cents: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="field">
                  <span>Frete Nacional (centavos)</span>
                  <input
                    type="number"
                    value={storeInfo.national_shipping_fee_cents}
                    onChange={(e) =>
                      setStoreInfo({ ...storeInfo, national_shipping_fee_cents: Number(e.target.value) })
                    }
                  />
                </label>
              </div>
              <button type="submit" className="primary" style={{ marginTop: 12 }}>
                Salvar configurações da loja
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Modal Cadastro/Edição Produto + Busca Auxiliar TCGdex */}
      {productModalOpen && (
        <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && setProductModalOpen(false)}>
          <div className="modal">
            <div className="modal-head">
              <h2>{editingProduct ? 'Editar produto' : 'Cadastrar produto'}</h2>
              <button type="button" className="round-btn" onClick={() => setProductModalOpen(false)}>
                ×
              </button>
            </div>

            {/* Busca auxiliar TCGdex API (Seção 11) */}
            <div className="role-note">
              <strong>
                <Sparkles size={14} style={{ verticalAlign: 'middle' }} /> Busca auxiliar TCGdex (opcional)
              </strong>
              <p style={{ margin: '4px 0 8px' }}>
                Pesquise nome e número da carta para preencher sugestões. Preço, condição e estoque são sempre definidos por você.
              </p>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  style={{ flex: 1, height: 38, borderRadius: 10, padding: '0 10px', border: '1px solid var(--line)' }}
                  placeholder="Ex.: Charizard, Pikachu..."
                  value={tcgdexQuery}
                  onChange={(e) => setTcgdexQuery(e.target.value)}
                />
                <button type="button" className="ghost small-btn" onClick={handleTcgdexLookup} disabled={tcgdexSearching}>
                  <Search size={14} /> {tcgdexSearching ? '...' : 'Buscar'}
                </button>
              </div>
              {tcgdexResults.length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                  {tcgdexResults.map((c) => (
                    <button
                      key={c.tcgdex_id}
                      type="button"
                      className="applied-chip"
                      onClick={() => {
                        setFormState((prev) => ({
                          ...prev,
                          name: `${c.name} (${c.local_id})`,
                          card_number: c.local_id,
                          set_name: c.set_hint,
                          external_tcgdex_id: c.tcgdex_id,
                        }));
                        showToast('Metadados preenchidos! Revise condição e preço.');
                      }}
                    >
                      {c.name} #{c.local_id}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleSaveProduct}>
              <div className="admin-form-grid">
                <label className="field full">
                  <span>Nome do produto *</span>
                  <input
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>SKU *</span>
                  <input
                    required
                    disabled={!!editingProduct}
                    value={formState.sku}
                    onChange={(e) => setFormState({ ...formState, sku: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Categoria *</span>
                  <select
                    value={formState.category_id}
                    onChange={(e) => setFormState({ ...formState, category_id: Number(e.target.value) })}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Preço (R$) *</span>
                  <input
                    required
                    value={formState.price_reais}
                    onChange={(e) => setFormState({ ...formState, price_reais: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Preço promocional (R$)</span>
                  <input
                    value={formState.promo_reais}
                    onChange={(e) => setFormState({ ...formState, promo_reais: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Estoque disponível *</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formState.stock_qty}
                    onChange={(e) => setFormState({ ...formState, stock_qty: Number(e.target.value) })}
                  />
                </label>
                <label className="field">
                  <span>Status</span>
                  <select
                    value={formState.status}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value as any })}
                  >
                    <option value="published">Publicado</option>
                    <option value="draft">Rascunho</option>
                    <option value="paused">Pausado</option>
                  </select>
                </label>
                <label className="field">
                  <span>Condição</span>
                  <input
                    value={formState.condition}
                    onChange={(e) => setFormState({ ...formState, condition: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Idioma</span>
                  <input
                    value={formState.language}
                    onChange={(e) => setFormState({ ...formState, language: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Número da carta</span>
                  <input
                    value={formState.card_number}
                    onChange={(e) => setFormState({ ...formState, card_number: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Coleção / Série</span>
                  <input
                    value={formState.set_name}
                    onChange={(e) => setFormState({ ...formState, set_name: e.target.value })}
                  />
                </label>
                <label className="field full">
                  <span>URL de foto própria/autorizada (opcional)</span>
                  <input
                    placeholder="https://..."
                    value={formState.image_url}
                    onChange={(e) => setFormState({ ...formState, image_url: e.target.value })}
                  />
                </label>
                <label className="field full">
                  <span>Descrição</span>
                  <textarea
                    value={formState.description}
                    onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  />
                </label>
                <label className="field full">
                  <input
                    type="checkbox"
                    checked={formState.featured}
                    onChange={(e) => setFormState({ ...formState, featured: e.target.checked })}
                  />{' '}
                  Exibir nos destaques da página inicial
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="ghost" onClick={() => setProductModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="primary">
                  Salvar produto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Gerenciar Pedido */}
      {selectedOrder && (
        <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && setSelectedOrder(null)}>
          <div className="modal">
            <div className="modal-head">
              <h2>Pedido {selectedOrder.order_code}</h2>
              <button type="button" className="round-btn" onClick={() => setSelectedOrder(null)}>
                ×
              </button>
            </div>
            <form onSubmit={handleUpdateOrder}>
              <p className="dark-note">
                Status financeiro atual: <b>{selectedOrder.payment_status}</b>. Etapas logísticas só avançam se o pagamento estiver aprovado.
              </p>
              <label className="field">
                <span>Status operacional do pedido</span>
                <select value={orderNextStatus} onChange={(e) => setOrderNextStatus(e.target.value)}>
                  <option value="awaiting_payment">Aguardando pagamento</option>
                  <option value="confirmed">Confirmado</option>
                  <option value="preparing">Em preparação</option>
                  <option value="ready_for_pickup">Pronto para retirada</option>
                  <option value="shipped">Enviado</option>
                  <option value="completed">Concluído</option>
                  <option value="cancelled">Cancelado</option>
                </select>
              </label>
              <label className="field">
                <span>Código de rastreio (quando enviado)</span>
                <input
                  value={orderTracking}
                  onChange={(e) => setOrderTracking(e.target.value)}
                  placeholder="Ex.: AA123456789BR"
                />
              </label>
              <div className="modal-actions">
                <button type="button" className="ghost" onClick={() => setSelectedOrder(null)}>
                  Fechar
                </button>
                <button type="submit" className="primary">
                  Atualizar pedido
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
