import React, { useEffect, useRef, useState } from 'react';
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
  LogOut, TrendingUp, DollarSign, ImagePlus,
} from 'lucide-react';
import { api, formatBRL } from '../services/api';
import { Category, Conversation, Order, Product, StoreInfo, ManualPayment, ManualPaymentSettings } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BrandSymbol } from '../components/MascotSvg';
import { imageFileToDataUrl } from '../utils/image';

type AdminTab = 'overview' | 'products' | 'orders' | 'payments' | 'customers' | 'messages' | 'interests' | 'settings';
type ProductModalSection = 'finder' | 'sealed' | 'details';

export const AdminPage: React.FC = () => {
  const { user, loading: authLoading, refreshUser, logout } = useAuth();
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
  const [sealedQuery, setSealedQuery] = useState('');
  const [sealedResults, setSealedResults] = useState<any[]>([]);
  const [sealedSearching, setSealedSearching] = useState(false);
  const [productModalSection, setProductModalSection] = useState<ProductModalSection>('finder');
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [currentAdminPassword, setCurrentAdminPassword] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [savingAdminAccount, setSavingAdminAccount] = useState(false);

  const [formState, setFormState] = useState({
    sku: '',
    name: '',
    description: '',
    category_id: 1,
    price_reais: '25.00',
    cost_reais: '0.00',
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
  const [uploadingChatImage, setUploadingChatImage] = useState(false);
  const [inboxSearch, setInboxSearch] = useState('');
  const adminChatEndRef = useRef<HTMLDivElement | null>(null);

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

  // Atualiza a caixa de entrada periodicamente enquanto o administrador acompanha o chat.
  useEffect(() => {
    if (user?.role !== 'admin' || tab !== 'messages') return;
    let active = true;
    const refreshInbox = async () => {
      try {
        const latest = await api.adminInbox();
        if (active) setInbox(latest);
      } catch { /* a interface mantém a última lista disponível */ }
    };
    refreshInbox();
    const interval = window.setInterval(refreshInbox, 7000);
    return () => { active = false; window.clearInterval(interval); };
  }, [user?.id, user?.role, tab]);

  useEffect(() => {
    const selected = inbox.find((conversation) => conversation.id === activeConvId);
    if (tab === 'messages' && selected) {
      adminChatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeConvId, inbox, tab]);

  useEffect(() => {
    if (tab !== 'messages' || !activeConvId) return;
    let active = true;
    api.getConversation(activeConvId).then((detail) => {
      if (active) setInbox((prev) => prev.map((conv) => conv.id === activeConvId ? detail : conv));
    }).catch(() => {});
    return () => { active = false; };
  }, [activeConvId, tab]);

  useEffect(() => { if (user?.email) setAdminEmailInput(user.email); }, [user?.email]);

  if (authLoading || !user || user.role !== 'admin') {
    return <div className="wrap" style={{ padding: '40px 0' }}>Verificando permissões...</div>;
  }

  const openNewProduct = () => {
    setEditingProduct(null);
    setProductModalSection('finder');
    setTcgdexResults([]);
    setTcgdexQuery('');
    setSealedQuery('');
    setSealedResults([]);
    setFormState({
      sku: `PKM-${Date.now().toString().slice(-6)}`,
      name: '',
      description: '',
      category_id: categories[0]?.id || 1,
      price_reais: '25.00',
      cost_reais: '0.00',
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
    setProductModalSection('details');
    setTcgdexResults([]);
    setFormState({
      sku: p.sku,
      name: p.name,
      description: p.description || '',
      category_id: p.category_id,
      price_reais: (p.price_cents / 100).toFixed(2),
      cost_reais: ((p.cost_cents || 0) / 100).toFixed(2),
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
      external_tcgdex_id: p.external_tcgdex_id || '',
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

  const handleSealedLookup = async () => {
    if (sealedQuery.trim().length < 2) return;
    setSealedSearching(true);
    try {
      const response = await api.adminSearchSealedProducts(sealedQuery);
      setSealedResults(response.results || []);
      if (!response.results?.length) showToast('Nenhum produto lacrado encontrado para esse termo.');
    } catch (err: any) {
      showToast(err.message || 'Não foi possível consultar o catálogo de produtos lacrados.');
    } finally {
      setSealedSearching(false);
    }
  };

  const selectSealedProduct = (item: any) => {
    const kind = String(item.kind || '').toUpperCase();
    const category = categories.find((entry) =>
      kind.includes('DECK') ? entry.name.toLowerCase().includes('deck') :
      kind.includes('BOOSTER') ? entry.name.toLowerCase().includes('booster') :
      entry.name.toLowerCase().includes('lacrado')
    ) || categories[0];
    const safeSku = `SEALED-${String(item.sku || item.product_id).toUpperCase().replace(/[^A-Z0-9-]/g, '-').slice(0, 48)}`;
    setFormState((prev) => ({
      ...prev,
      sku: safeSku,
      name: item.name || prev.name,
      description: [
        'Produto Pokémon TCG lacrado conforme registro do catálogo externo.',
        item.set_name ? `Coleção: ${item.set_name}.` : '',
        item.release_date ? `Lançamento: ${item.release_date}.` : '',
        item.pack_count ? `Quantidade de boosters indicada na ficha: ${item.pack_count}.` : '',
        'Confirme idioma, conteúdo da caixa e integridade do lacre antes de publicar o anúncio.',
      ].filter(Boolean).join('\n'),
      category_id: category?.id || prev.category_id,
      set_name: item.set_name || prev.set_name,
      card_number: item.sku || item.product_id || '',
      condition: 'Lacrado',
      language: Array.isArray(item.languages) && item.languages.length ? item.languages.join(', ') : 'A confirmar',
      finish: 'Lacrado',
      tag: kind || 'PRODUTO LACRADO',
      external_tcgdex_id: `sealed:${item.product_id || item.sku}`,
      image_url: item.image_url || prev.image_url,
    }));
    setProductModalSection('details');
    showToast('Produto selecionado. Confira a descrição e defina preço, custo, estoque e idioma real antes de salvar.');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const parseMoney = (value: string) => Number(value.replace(',', '.'));
    const priceValue = parseMoney(formState.price_reais);
    const costValue = parseMoney(formState.cost_reais || '0');
    const promoValue = formState.promo_reais ? parseMoney(formState.promo_reais) : null;
    if (!formState.name.trim() || !formState.sku.trim()) {
      showToast('Preencha o nome e o SKU do produto.');
      return;
    }
    if (!Number.isFinite(priceValue) || priceValue <= 0) {
      showToast('Informe um preço de venda válido e maior que zero.');
      return;
    }
    if (!Number.isFinite(costValue) || costValue < 0) {
      showToast('Confira o custo de aquisição. Use zero quando ainda não souber o custo.');
      return;
    }
    if (promoValue !== null && (!Number.isFinite(promoValue) || promoValue < 0 || promoValue > priceValue)) {
      showToast('O preço promocional precisa ser válido e não pode superar o preço normal.');
      return;
    }
    if (!Number.isInteger(Number(formState.stock_qty)) || Number(formState.stock_qty) < 0) {
      showToast('O estoque deve ser um número inteiro igual ou maior que zero.');
      return;
    }
    const price_cents = Math.round(priceValue * 100);
    const promo_price_cents = promoValue === null ? null : Math.round(promoValue * 100);

    const payload = {
      sku: formState.sku,
      name: formState.name,
      description: formState.description,
      category_id: Number(formState.category_id),
      game_id: 1,
      price_cents,
      cost_cents: Math.round(costValue * 100),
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
    if (!window.confirm(`Deseja excluir "${p.name}" definitivamente do catálogo?

Essa ação remove o produto, fotos e histórico de estoque. Pedidos antigos mantêm o nome e o preço registrados na compra.`)) {
      return;
    }
    await api.adminArchiveProduct(p.id);
    showToast('Produto excluído do catálogo.');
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

  const handleAdminChatImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file || !activeConvId) return;
    if (!['image/avif', 'image/gif', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Formato de imagem não suportado.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('A imagem deve ter no máximo 5 MB.');
      return;
    }

    setUploadingChatImage(true);
    try {
      const updated = await api.sendImageMessage(activeConvId, file);
      setInbox((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (err: any) {
      showToast(err.message || 'Erro ao enviar imagem.');
    } finally {
      setUploadingChatImage(false);
    }
  };

  const activeConv = inbox.find((c) => c.id === activeConvId) || null;
  const filteredInbox = inbox.filter((c) => `${c.customer_name} ${c.customer_email} ${c.subject} ${c.last_message}`.toLowerCase().includes(inboxSearch.toLowerCase()));

  const handleSelectConversation = async (id: number) => {
    setActiveConvId(id);
  };
  const paidOrders = orders.filter((order) => order.payment_status === 'approved');
  const calculatedRevenue = paidOrders.reduce((sum, order) => sum + Number(order.total_cents || 0), 0);
  const productById = new Map(products.map((product) => [product.id, product]));
  const calculatedProfit = paidOrders.reduce((sum, order) => sum + (order.items || []).reduce((itemSum, item) => {
    const product = item.product_id ? productById.get(item.product_id) : undefined;
    const unitCost = Number(item.unit_cost_cents ?? product?.cost_cents ?? 0);
    if (unitCost <= 0) return itemSum; // Sem custo informado, não inventa margem de lucro.
    return itemSum + Math.max(0, Number(item.unit_price_cents || 0) - unitCost) * Number(item.quantity || 0);
  }, 0), 0);
  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - index));
    const next = new Date(date); next.setDate(next.getDate() + 1);
    const value = paidOrders.filter((order) => { const created = new Date(order.created_at); return created >= date && created < next; }).reduce((sum, order) => sum + Number(order.total_cents || 0), 0);
    return { label: date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), value };
  });
  const maxDailyRevenue = Math.max(1, ...lastSevenDays.map((day) => day.value));

  return (
    <div className="wrap">
      <div className="admin-intro">
        <div className="eyebrow">Gestão da loja · RBAC Protegido</div>
        <h1>Painel Administrativo</h1>
        <p>Gerencie sua loja, acompanhe resultados e controle pedidos, catálogo e pagamentos.</p>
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
                  <h2>Visão geral da Cardare</h2>
                  <p>Acompanhe vendas, margem, clientes e o catálogo em um só lugar.</p>
                </div>
                <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" className="ghost small-btn" onClick={() => { logout(); navigate('/'); }}><LogOut size={15} /> Sair</button><button type="button" className="primary small-btn" onClick={openNewProduct}><Plus size={16} /> Novo produto</button></div>
              </div>

              <div className="admin-kpis admin-kpis-rich">
                <div className="kpi"><small>Faturamento recebido</small><strong>{formatBRL(calculatedRevenue || overview.paid_revenue_cents)}</strong><em>{paidOrders.length} pedidos pagos</em></div>
                <div className="kpi"><small>Lucro bruto estimado</small><strong>{formatBRL(calculatedProfit)}</strong><em>Itens sem custo informado ficam fora do cálculo</em></div>
                <div className="kpi"><small>Clientes</small><strong>{customers.filter((customer) => customer.role !== 'admin').length}</strong><em>Contas de clientes cadastradas</em></div>
                <div className="kpi"><small>Produtos no catálogo</small><strong>{products.filter((product) => product.status !== 'archived').length}</strong><em>{products.reduce((sum, product) => sum + Number(product.stock_qty || 0), 0)} unidades em estoque</em></div>
              </div>
              <div className="admin-analytics-grid">
                <section className="admin-card admin-chart-card">
                  <div className="admin-card-head"><div><h3>Faturamento dos últimos 7 dias</h3><small>Pedidos com pagamento confirmado</small></div><TrendingUp size={20} /></div>
                  <div className="admin-bars" role="img" aria-label="Gráfico de faturamento por dia">
                    {lastSevenDays.map((day) => <div className="admin-bar-column" key={day.label}><strong>{day.value ? formatBRL(day.value) : '—'}</strong><div className="admin-bar-track"><span style={{height:`${Math.max(day.value ? 8 : 3, (day.value / maxDailyRevenue) * 100)}%`}} /></div><small>{day.label}</small></div>)}
                  </div>
                </section>
                <section className="admin-card admin-chart-card">
                  <div className="admin-card-head"><div><h3>Resumo da operação</h3><small>Visão consolidada do negócio</small></div><DollarSign size={20} /></div>
                  <div className="admin-summary-list"><div><span>Pedidos realizados</span><b>{orders.length}</b></div><div><span>Pedidos aguardando</span><b>{orders.filter((order) => !['completed','cancelled'].includes(order.order_status)).length}</b></div><div><span>Estoque baixo</span><b>{products.filter((product) => product.status !== 'archived' && product.stock_qty <= 3).length}</b></div><div><span>Mensagens e interesses</span><b>{(overview.unread_messages || 0) + (overview.open_interest_requests || 0)}</b></div></div>
                </section>
              </div>
            </>
          )}

          {tab === 'products' && (
            <>
              <div className="admin-topbar">
                <div>
                  <h2>Produtos e Estoque</h2>
                  <p>Gerencie preços, custo, quantidade e fotos dos seus produtos. A exclusão pede confirmação antes de remover.</p>
                </div>
                <button type="button" className="primary small-btn" onClick={openNewProduct}>
                  <Plus size={16} /> Cadastrar produto
                </button>
              </div>

              {/* Cards responsivos no mobile + tabela no desktop (Seção 4.7) */}
              <div className="admin-mobile-cards">
                {products.length === 0 && <div className="empty-state"><Package size={30} /><strong>Seu catálogo está vazio</strong><p>Cadastre suas cartas e produtos para começar a vender. Nenhum item de demonstração foi incluído.</p><button type="button" className="primary small-btn" onClick={openNewProduct}><Plus size={15} /> Cadastrar primeiro produto</button></div>}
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
                        <button type="button" className="danger-btn small-btn" title="Excluir produto" aria-label={`Excluir ${p.name}`} onClick={() => handleArchiveProduct(p)}>
                          <XCircle size={14} /> Excluir
                        </button>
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
                <h3>Atendimento ({inbox.length})</h3>
                <input className="inbox-search" aria-label="Buscar conversa" placeholder="Buscar cliente ou assunto..." value={inboxSearch} onChange={(e) => setInboxSearch(e.target.value)} />
                {filteredInbox.length === 0 && <div className="empty-state">Nenhuma conversa encontrada.</div>}
                {filteredInbox.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    className={`inbox-item ${c.id === activeConvId ? 'active' : ''}`}
                    onClick={() => handleSelectConversation(c.id)}
                  >
                    <strong>
                      {c.customer_name} {c.unread_by_admin > 0 ? `· ${c.unread_by_admin} nova(s)` : ''}
                    </strong>
                    <small>{c.subject}</small>
                    <small>{c.last_message || c.customer_email}</small>
                    <small>{new Date(c.updated_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small>
                  </button>
                ))}
              </aside>
              <div className="inbox-detail">
                <div className="inbox-detail-head">
                  {activeConv ? <><strong>{activeConv.customer_name}</strong><small style={{ display: 'block', color: 'var(--muted)', fontWeight: 500, marginTop: 3 }}>{activeConv.customer_email} · {activeConv.subject}{activeConv.order_code ? ` · Pedido ${activeConv.order_code}` : ''}</small></> : 'Selecione uma conversa para iniciar o atendimento'}
                </div>
                <div className="inbox-messages">
                  {activeConv?.messages?.map((m) => (
                    <div key={m.id} className={`message ${m.sender_role === 'admin' ? 'mine' : ''}`}>
                      <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{m.body}</div>
                      {m.image_url && <img src={m.image_url} alt="Imagem enviada na conversa" loading="lazy" style={{ display: 'block', maxWidth: '100%', maxHeight: 280, borderRadius: 8, marginTop: 8 }} />}
                      <div className="message-meta"><span>{m.sender_name}</span><span>{new Date(m.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span></div>
                    </div>
                  ))}
                  {activeConv && (!activeConv.messages || activeConv.messages.length === 0) && <div className="empty-state">Essa conversa ainda não tem mensagens.</div>}
                  <div ref={adminChatEndRef} />
                </div>
                {activeConv && (
                  <form className="inbox-compose" onSubmit={handleAdminReply}>
                    <label className="ghost small-btn" title="Enviar imagem">
                      <ImagePlus size={14} />
                      <input
                        type="file"
                        accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
                        onChange={handleAdminChatImageChange}
                        disabled={uploadingChatImage}
                        aria-label="Enviar imagem na conversa"
                        style={{ display: 'none' }}
                      />
                    </label>
                    <input
                      placeholder="Responder ao cliente..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      maxLength={1500}
                      required
                    />
                    <button type="submit" className="primary small-btn" disabled={!replyText.trim() || uploadingChatImage}>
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
                      <span className="status pending">{p.method === 'card_on_delivery' ? 'Cartão na entrega/retirada' : 'Aguardando conferência'}</span>
                    </div>
                    <p style={{ fontSize: 12, marginBottom: 4 }}>Valor informado: <b>{formatBRL(p.amount_cents)}</b> · Total esperado: <b>{formatBRL(p.order_total_cents || 0)}</b></p>
                    <p className="dark-note">Referência: <b>{p.proof_reference || (p.method === 'card_on_delivery' ? 'Pagamento presencial aguardando recebimento' : '—')}</b><br />Observação: {p.customer_note || '—'}</p>{p.proof_file_data && <a className="text-link" href={p.proof_file_data} target="_blank" rel="noreferrer">Abrir comprovante anexado</a>}
                    <label className="field"><span>Nota interna da conferência (opcional)</span><input id={`review-note-${p.id}`} placeholder="Ex.: crédito localizado no extrato" /></label>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button type="button" className="primary small-btn" disabled={reviewingPaymentId === p.id} onClick={async () => {
                        const note = (document.getElementById(`review-note-${p.id}`) as HTMLInputElement)?.value || '';
                        if (!window.confirm(p.method === 'card_on_delivery' ? `Você recebeu o pagamento com cartão na maquininha para o pedido ${p.order_code}?` : `Você conferiu no banco que ${formatBRL(p.amount_cents)} entrou na conta da loja para o pedido ${p.order_code}?`)) return;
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
                    onChange={(e) => setStoreInfo({ ...storeInfo, national_shipping_fee_cents: Number(e.target.value) })}
                  />
                </label>
                <label className="field"><span>WhatsApp (somente números)</span><input value={storeInfo.whatsapp_number} onChange={(e) => setStoreInfo({ ...storeInfo, whatsapp_number: e.target.value })} /></label>
                <label className="field"><span>WhatsApp exibido</span><input value={storeInfo.whatsapp_display} onChange={(e) => setStoreInfo({ ...storeInfo, whatsapp_display: e.target.value })} /></label>
                <label className="field"><span>Instagram</span><input value={storeInfo.instagram_handle} onChange={(e) => setStoreInfo({ ...storeInfo, instagram_handle: e.target.value })} /></label>
                <label className="field"><span>E-mail de contato</span><input type="email" value={storeInfo.contact_email} onChange={(e) => setStoreInfo({ ...storeInfo, contact_email: e.target.value })} /></label>
                <label className="field full"><span>Link do Google Maps</span><input value={storeInfo.maps_url} onChange={(e) => setStoreInfo({ ...storeInfo, maps_url: e.target.value })} /></label>
              </div>
              <h3 className="admin-settings-section-title">Página Sobre Nós</h3>
              <p className="dark-note">Esses textos aparecem na página pública da loja. Deixei Valparaíso de Goiás como localidade inicial; endereço completo e horários podem ser ajustados aqui.</p>
              <div className="admin-form-grid">
                <label className="field full"><span>Título principal</span><input value={storeInfo.about_heading || ''} onChange={(e) => setStoreInfo({ ...storeInfo, about_heading: e.target.value })} /></label>
                <label className="field full"><span>Apresentação curta</span><textarea value={storeInfo.about_intro || ''} onChange={(e) => setStoreInfo({ ...storeInfo, about_intro: e.target.value })} /></label>
                <label className="field full"><span>História da Cardare</span><textarea rows={5} value={storeInfo.about_story || ''} onChange={(e) => setStoreInfo({ ...storeInfo, about_story: e.target.value })} /></label>
              </div>
              <h3 className="admin-settings-section-title">Proprietário / fundador</h3>
              <div className="admin-form-grid">
                <label className="field"><span>Nome do proprietário</span><input value={storeInfo.owner_name || ''} onChange={(e) => setStoreInfo({ ...storeInfo, owner_name: e.target.value })} placeholder="Nome que será exibido no site" /></label>
                <label className="field"><span>Cargo / função</span><input value={storeInfo.owner_role || ''} onChange={(e) => setStoreInfo({ ...storeInfo, owner_role: e.target.value })} placeholder="Fundador e proprietário" /></label>
                <label className="field full"><span>Biografia</span><textarea rows={4} value={storeInfo.owner_bio || ''} onChange={(e) => setStoreInfo({ ...storeInfo, owner_bio: e.target.value })} placeholder="Conte a história do proprietário e sua relação com Pokémon TCG." /></label>
                <label className="field full"><span>Foto do proprietário — URL</span><input value={storeInfo.owner_photo_url || ''} onChange={(e) => setStoreInfo({ ...storeInfo, owner_photo_url: e.target.value })} placeholder="https://... ou envie um arquivo abaixo" /></label>
                <label className="field full"><span>Ou enviar foto do computador</span><input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; try { const data = await imageFileToDataUrl(file); setStoreInfo({ ...storeInfo, owner_photo_url: data }); showToast('Foto otimizada e pronta para salvar.'); } catch (err: any) { showToast(err.message || 'Não foi possível carregar a foto.'); } e.currentTarget.value = ''; }} /></label>
                {storeInfo.owner_photo_url && <div className="field full"><span>Prévia da foto</span><img className="admin-image-preview" src={storeInfo.owner_photo_url} alt="Prévia do proprietário" style={{width:140,height:140,objectFit:'cover',borderRadius:16}} /></div>}
                <label className="field full"><span>Frase / mensagem do proprietário</span><input value={storeInfo.owner_quote || ''} onChange={(e) => setStoreInfo({ ...storeInfo, owner_quote: e.target.value })} /></label>
                <label className="field full"><span>Áreas de atuação (uma por linha)</span><textarea rows={3} value={storeInfo.owner_highlights || ''} onChange={(e) => setStoreInfo({ ...storeInfo, owner_highlights: e.target.value })} placeholder={'Atendimento próximo\nCuradoria de cartas\nComunidade TCG'} /></label>
              </div>
              <button type="submit" className="primary" style={{ marginTop: 12 }}>Salvar dados e conteúdo da loja</button>

              <div className="admin-account-box">
                <h3>Credenciais do administrador</h3>
                <p className="dark-note">Altere o e-mail de acesso e, se desejar, a senha. É obrigatório informar a senha atual para confirmar a mudança.</p>
                <div>
                  <div className="admin-form-grid">
                    <label className="field"><span>Novo e-mail de acesso</span><input type="email" required value={adminEmailInput} onChange={(e) => setAdminEmailInput(e.target.value)} /></label>
                    <label className="field"><span>Senha atual *</span><input type="password" required value={currentAdminPassword} onChange={(e) => setCurrentAdminPassword(e.target.value)} /></label>
                    <label className="field full"><span>Nova senha (opcional, mínimo 8 caracteres)</span><input type="password" minLength={8} value={newAdminPassword} onChange={(e) => setNewAdminPassword(e.target.value)} /></label>
                  </div>
                  <button className="primary small-btn" type="button" disabled={savingAdminAccount} onClick={async () => {
                    if (!currentAdminPassword || !adminEmailInput) { showToast('Informe o e-mail e a senha atual.'); return; }
                    setSavingAdminAccount(true);
                    try {
                      await api.adminUpdateAccount({ current_password: currentAdminPassword, email: adminEmailInput, new_password: newAdminPassword || undefined });
                      await refreshUser(); setCurrentAdminPassword(''); setNewAdminPassword('');
                      showToast('Credenciais atualizadas com sucesso.');
                    } catch (err: any) { showToast(err.message || 'Não foi possível atualizar as credenciais.'); }
                    finally { setSavingAdminAccount(false); }
                  }}>{savingAdminAccount ? 'Salvando...' : 'Atualizar credenciais'}</button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Modal Cadastro/Edição Produto + TCG Finder */}
      {productModalOpen && (
        <div className="modal-backdrop open" onClick={(e) => e.target === e.currentTarget && setProductModalOpen(false)}>
          <div className="modal">
            <div className="modal-head">
              <h2>{editingProduct ? 'Editar produto' : 'Cadastrar produto'}</h2>
              <button type="button" className="round-btn" onClick={() => setProductModalOpen(false)}>
                ×
              </button>
            </div>

            <div className="admin-product-tabs">
              <button type="button" className={productModalSection === 'finder' ? 'active' : ''} onClick={() => setProductModalSection('finder')}>
                <Sparkles size={15} /> Cartas
              </button>
              <button type="button" className={productModalSection === 'sealed' ? 'active' : ''} onClick={() => setProductModalSection('sealed')}>
                <Package size={15} /> Produtos lacrados
              </button>
              <button type="button" className={productModalSection === 'details' ? 'active' : ''} onClick={() => setProductModalSection('details')}>
                <Package size={15} /> Dados do produto
              </button>
            </div>

            {productModalSection === 'finder' && (
              <section className="tcg-finder-panel">
                <div>
                  <strong>Encontre a carta na base TCGdex</strong>
                  <p>Digite o nome da carta, por exemplo “Mega Gardevoir”. A busca mostra as impressões encontradas; escolha a versão que corresponde à sua carta.</p>
                </div>
                <div className="tcg-finder-search">
                  <input
                    aria-label="Nome da carta para pesquisar"
                    placeholder="Ex.: Mega Gardevoir, Charizard ex, Pikachu..."
                    value={tcgdexQuery}
                    onChange={(e) => setTcgdexQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleTcgdexLookup(); } }}
                  />
                  <button type="button" className="primary small-btn" onClick={handleTcgdexLookup} disabled={tcgdexSearching || tcgdexQuery.trim().length < 2}>
                    <Search size={14} /> {tcgdexSearching ? 'Pesquisando...' : 'Pesquisar cartas'}
                  </button>
                </div>
                {tcgdexResults.length > 0 ? (
                  <div className="tcg-finder-results">
                    {tcgdexResults.map((card) => (
                      <button key={card.tcgdex_id} type="button" className="tcg-finder-result" onClick={async () => {
                        setTcgdexSearching(true);
                        try {
                          const detail = await api.getTcgdexCardDetail(card.tcgdex_id, card.tcgdex_lang || 'pt');
                          setFormState((prev) => ({
                            ...prev,
                            name: detail.name || card.name,
                            description: detail.description || '',
                            card_number: detail.localId || card.local_id,
                            set_name: detail.setName || card.set_hint,
                            rarity: detail.rarity || '',
                            finish: detail.finish || prev.finish,
                            external_tcgdex_id: detail.id || card.tcgdex_id,
                            image_url: detail.image_url || card.image_url || card.reference_preview || '',
                          }));
                          setProductModalSection('details');
                          showToast('Carta selecionada. Nome, coleção, raridade, descrição e URL da imagem preenchidos. Defina preço, condição e estoque.');
                        } catch (err: any) { showToast(err.message || 'Não foi possível carregar os dados completos da carta.'); }
                        finally { setTcgdexSearching(false); }
                      }}>
                        <span className="tcg-finder-image">
                          {card.reference_preview ? <img src={card.reference_preview} alt={`Carta ${card.name}`} loading="lazy" /> : <span>🃏</span>}
                        </span>
                        <span className="tcg-finder-meta">
                          <strong>{card.name}</strong>
                          <small>{card.set_hint} · #{card.local_id}</small>
                          <small>{card.rarity || 'Raridade não informada'} · {card.tcgdex_id}</small>
                          <em>Selecionar esta impressão →</em>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="tcg-finder-empty">{tcgdexSearching ? 'Consultando a base de cartas...' : 'Os resultados da pesquisa aparecerão aqui. A base TCGdex é gratuita e não exige chave de API.'}</div>
                )}
                <button type="button" className="ghost small-btn" onClick={() => setProductModalSection('details')}>Continuar com cadastro manual</button>
              </section>
            )}

            {productModalSection === 'sealed' && (
              <section className="tcg-finder-panel">
                <div>
                  <strong>Buscar ETBs, Starter Decks, boosters e coleções</strong>
                  <p>Consulte o catálogo externo de produtos lacrados. A fonte é independente e não é uma API oficial da The Pokémon Company; use os dados como referência e confira a embalagem antes de publicar.</p>
                </div>
                <div className="role-note">
                  <strong>Configuração necessária</strong>
                  <p style={{ margin: '4px 0 0' }}>O administrador do backend precisa definir <code>POKEMON_TCG_API_KEY</code>. A chave fica protegida no servidor, não no navegador. Sem ela, use o cadastro manual ou a aba Cartas.</p>
                  <a className="text-link" href="https://pokemontcgapi.com/docs/api/sealed" target="_blank" rel="noreferrer">Ver documentação e obter uma chave</a>
                </div>
                <div className="tcg-finder-search">
                  <input
                    aria-label="Buscar produto lacrado"
                    placeholder="Ex.: Elite Trainer Box, Starter Deck, 151..."
                    value={sealedQuery}
                    onChange={(e) => setSealedQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSealedLookup(); } }}
                  />
                  <button type="button" className="primary small-btn" onClick={handleSealedLookup} disabled={sealedSearching || sealedQuery.trim().length < 2}>
                    <Search size={14} /> {sealedSearching ? 'Pesquisando...' : 'Pesquisar produtos'}
                  </button>
                </div>
                {sealedResults.length > 0 ? (
                  <div className="tcg-finder-results sealed-finder-results">
                    {sealedResults.map((item) => (
                      <button key={item.product_id} type="button" className="tcg-finder-result" onClick={() => selectSealedProduct(item)}>
                        <span className="tcg-finder-image">
                          {item.image_url ? <img src={item.image_url} alt={`Produto ${item.name}`} loading="lazy" /> : <span>📦</span>}
                        </span>
                        <span className="tcg-finder-meta">
                          <strong>{item.name}</strong>
                          <small>{item.kind || 'Produto lacrado'}{item.set_name ? ` · ${item.set_name}` : ''}</small>
                          <small>{item.sku}{item.pack_count ? ` · ${item.pack_count} boosters` : ''}</small>
                          <em>Usar esta ficha →</em>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="tcg-finder-empty">{sealedSearching ? 'Consultando produtos lacrados...' : 'Pesquise pelo nome do produto. A busca só fica ativa depois de configurar a chave do catálogo no backend.'}</div>
                )}
                <button type="button" className="ghost small-btn" onClick={() => setProductModalSection('details')}>Cadastrar produto manualmente</button>
              </section>
            )}

            {productModalSection === 'details' && (
              <div className="role-note">
                <strong><Sparkles size={14} style={{ verticalAlign: 'middle' }} /> Dados de identificação do produto</strong>
                <p style={{ margin: '4px 0 0' }}>Confira nome, coleção, descrição e imagem. O preço de venda, custo, estoque, idioma e condição do item real são sempre definidos por você.</p>
              </div>
            )}

            {productModalSection === 'details' && <form onSubmit={handleSaveProduct}>
              <div className="admin-form-grid">
                <div className="field full form-section-label"><strong>Identificação</strong><small>Nome, referência, categoria e detalhes do item.</small></div>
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
                  <span>Custo de aquisição (R$)</span>
                  <input inputMode="decimal" value={formState.cost_reais} onChange={(e) => setFormState({ ...formState, cost_reais: e.target.value })} placeholder="Quanto a loja pagou" />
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
                <label className="field">
                  <span>Raridade</span>
                  <input
                    value={formState.rarity}
                    onChange={(e) => setFormState({ ...formState, rarity: e.target.value })}
                    placeholder="Ex.: Ultra Rara, Ilustração Rara"
                  />
                </label>
                <label className="field full">
                  <span>URL da imagem da carta (preenchida pela TCGdex; editável)</span>
                  <input
                    placeholder="https://..."
                    value={formState.image_url}
                    onChange={(e) => setFormState({ ...formState, image_url: e.target.value })}
                  />
                  {formState.image_url && <><img className="admin-image-preview" src={formState.image_url} alt="Prévia do produto" onError={(e) => { e.currentTarget.style.display = 'none'; }} /><button type="button" className="ghost small-btn image-clear-btn" onClick={() => setFormState((prev) => ({ ...prev, image_url: '' }))}>Remover imagem atual</button></>}
                </label>
                <label className="field full"><span>Ou enviar imagem do computador</span><input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; try { const data = await imageFileToDataUrl(file); setFormState((prev) => ({ ...prev, image_url: data })); showToast('Imagem otimizada e adicionada ao produto.'); } catch (err: any) { showToast(err.message || 'Não foi possível carregar a imagem.'); } e.currentTarget.value = ''; }} /></label>
                <label className="field full">
                  <span>Descrição</span>
                  <textarea
                    value={formState.description}
                    onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  />
                </label>
                <div className="field full form-section-label"><strong>Preço e estoque</strong><small>Revise valores e disponibilidade antes de publicar.</small></div>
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
            </form>}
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
