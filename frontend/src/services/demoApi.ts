import type { Category, Game, Product, StoreInfo, User } from '../types';

export const DEMO_ADMIN_EMAIL = 'admin@cardare.demo';
export const DEMO_ADMIN_PASSWORD = 'CardareDemo2026!';
const DB_KEY = 'cardare_demo_database_v2';
const TOKEN_KEY = 'cardare_token';
const SESSION_KEY = 'cardare_demo_session_v1';

type DemoDb = {
  adminEmail: string;
  adminPassword: string;
  store: StoreInfo;
  categories: Category[];
  games: Game[];
  products: Product[];
  orders: any[];
  interests: any[];
  messages: any[];
  manualSettings: any;
  customers: any[];
};

const demoUser = (email: string): User => ({
  id: 1,
  name: 'Administrador da Cardare',
  email,
  phone: '',
  role: 'admin',
  created_at: new Date().toISOString(),
});

const initialDb = (): DemoDb => {
  const categories: Category[] = [
    { id: 1, name: 'Cartas avulsas', slug: 'cartas-avulsas', icon: '🃏', subtitle: 'Singles e raridades', sort_order: 1 },
    { id: 2, name: 'Produtos lacrados', slug: 'produtos-lacrados', icon: '📦', subtitle: 'Boxes e coleções', sort_order: 2 },
    { id: 3, name: 'Boosters', slug: 'boosters', icon: '✨', subtitle: 'Abra novos pacotes', sort_order: 3 },
    { id: 4, name: 'Decks', slug: 'decks', icon: '🎴', subtitle: 'Prontos para jogar', sort_order: 4 },
    { id: 5, name: 'Acessórios', slug: 'acessorios', icon: '🧰', subtitle: 'Proteja sua coleção', sort_order: 5 },
    { id: 6, name: 'Códigos digitais', slug: 'codigos-digitais', icon: '⌘', subtitle: 'Pokémon TCG Live', sort_order: 6 },
  ];
  const makeProduct = (p: Partial<Product> & Pick<Product, 'id' | 'sku' | 'name' | 'category_id' | 'price_cents'>): Product => ({
    id: p.id, sku: p.sku, name: p.name, slug: p.slug || p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: p.description || 'Produto de demonstração da Cardare TCG Shop. Confira os detalhes e a condição antes da compra.',
    category_id: p.category_id, category_name: categories.find(c => c.id === p.category_id)?.name || 'Cartas avulsas',
    category_slug: categories.find(c => c.id === p.category_id)?.slug || 'cartas-avulsas', game_id: 1, game_name: 'Pokémon TCG',
    price_cents: p.price_cents, promo_price_cents: p.promo_price_cents ?? null,
    effective_price_cents: p.promo_price_cents && p.promo_price_cents < p.price_cents ? p.promo_price_cents : p.price_cents,
    stock_qty: p.stock_qty ?? 2, status: p.status || 'published', featured: p.featured ?? false, tag: p.tag || '',
    card_number: p.card_number || '', set_name: p.set_name || '', rarity: p.rarity || '', condition: p.condition || 'Near Mint',
    language: p.language || 'Português', finish: p.finish || 'Normal', condition_notes: p.condition_notes || '',
    image_url: p.image_url || '', cover_gradient: p.cover_gradient || 'linear-gradient(145deg,#4932a5,#a993ed)', glyph: p.glyph || '✦',
  });
  const store: StoreInfo = {
    store_name: 'Cardare TCG Shop', tagline: 'Sua próxima carta favorita está aqui.', legal_name: '', cnpj: '',
    address_line: 'Rua 61, Quadra 83, Lote 27B, Sala 5 (Sobreloja Jardim Céu Azul, 2ª Etapa), Valparaíso de Goiás - GO, 72871-061', access_instructions: 'Informações detalhadas de retirada serão confirmadas com a equipe.',
    opening_hours: 'Atendimento online. Horários presenciais a confirmar.', whatsapp_number: '556198911356', whatsapp_display: '(61) 98911-1356',
    instagram_handle: '@cardaretcg', contact_email: 'contato@cardaretcg.com', maps_url: 'https://www.google.com/maps/search/?api=1&query=Rua+61+Quadra+83+Lote+27B+Sala+5+Jardim+Ceu+Azul+Valparaiso+de+Goias+GO+72871-061',
    pickup_enabled: true, pickup_instructions: 'Retirada mediante combinação prévia com a loja.', local_delivery_enabled: true,
    local_delivery_fee_cents: 1500, national_shipping_enabled: true, national_shipping_fee_cents: 2990,
    about_heading: 'Uma loja feita por quem ama Pokémon TCG.',
    about_intro: 'A Cardare TCG Shop nasceu para aproximar jogadores, colecionadores e apaixonados pelo universo Pokémon TCG.',
    about_story: 'Estamos em Valparaíso de Goiás, Goiás, e queremos construir um espaço de confiança para encontrar cartas, descobrir novidades, fortalecer coleções e compartilhar a paixão pelo jogo. Nosso compromisso é oferecer informações claras sobre cada produto, atenção no atendimento e cuidado no envio e na retirada.',
    owner_name: '', owner_role: 'Proprietário', owner_bio: 'Este espaço está pronto para apresentar o fundador da Cardare: sua história, experiência com o Pokémon TCG e o que inspirou a criação da loja.',
    owner_photo_url: '', owner_quote: 'Cada coleção tem uma história. Queremos fazer parte da sua.',
    owner_highlights: 'Atendimento próximo\nCuradoria de cartas e colecionáveis\nComunidade Pokémon TCG',
  };
  return {
    adminEmail: DEMO_ADMIN_EMAIL, adminPassword: DEMO_ADMIN_PASSWORD, store, categories,
    games: [{ id: 1, name: 'Pokémon TCG', slug: 'pokemon-tcg' }],
    products: [],
    orders: [], interests: [], messages: [],
    manualSettings: { pix_key: '', pix_key_type: 'Chave aleatória', beneficiary_name: '', bank_name: '', pix_instructions: '' },
    customers: [],
  };
};

function readDb(): DemoDb {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as DemoDb;
  } catch { /* recarrega a base inicial em caso de dados inválidos */ }
  const db = initialDb();
  writeDb(db);
  return db;
}
function writeDb(db: DemoDb) { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
function bodyOf(options: RequestInit): any {
  if (!options.body || typeof options.body !== 'string') return {};
  try { return JSON.parse(options.body); } catch { return {}; }
}
function currentUser(db: DemoDb): User | null {
  const token = localStorage.getItem(TOKEN_KEY) || '';
  if (!token.startsWith('cardare-demo:')) return null;
  if (token.startsWith('cardare-demo:admin:')) return demoUser(db.adminEmail);
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) as User : null;
  } catch { return null; }
}
function slugify(value: string) { return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

export async function demoRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const db = readDb();
  const method = (options.method || 'GET').toUpperCase();
  const body = bodyOf(options);
  const url = new URL(path, window.location.origin);
  const pathname = url.pathname;
  let result: any;

  if (pathname === '/api/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    if (email !== db.adminEmail.toLowerCase() || body.password !== db.adminPassword) throw new Error('E-mail ou senha de demonstração incorretos.');
    localStorage.setItem(TOKEN_KEY, `cardare-demo:admin:${Date.now()}`);
    localStorage.setItem(SESSION_KEY, JSON.stringify(demoUser(db.adminEmail)));
    result = { access_token: localStorage.getItem(TOKEN_KEY), token_type: 'bearer', user: demoUser(db.adminEmail) };
  } else if (pathname === '/api/auth/me' && method === 'PATCH') {
    const user = currentUser(db);
    if (!user) throw new Error('Sessão de demonstração não encontrada. Entre novamente.');
    result = { ...user, ...body };
    localStorage.setItem(SESSION_KEY, JSON.stringify(result));
  } else if (pathname === '/api/auth/me') {
    result = currentUser(db);
    if (!result) throw new Error('Sessão de demonstração não encontrada. Entre novamente.');
  } else if (pathname === '/api/auth/logout') {
    localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(SESSION_KEY); result = { message: 'Sessão encerrada.' };
  } else if (pathname === '/api/auth/register' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    let phoneDigits = String(body.phone || '').replace(/\D/g, '');
    if ((phoneDigits.length === 12 || phoneDigits.length === 13) && phoneDigits.startsWith('55')) phoneDigits = phoneDigits.slice(2);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Informe um e-mail válido.');
    if (String(body.name || '').trim().length < 2) throw new Error('Informe seu nome completo.');
    if (String(body.password || '').length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');
    if (phoneDigits && phoneDigits.length !== 10 && phoneDigits.length !== 11) throw new Error('Telefone inválido. Informe DDD + número com 10 ou 11 dígitos.');
    if (db.customers.some((customer) => String(customer.email).toLowerCase() === email) || email === db.adminEmail.toLowerCase()) throw new Error('Este e-mail já está cadastrado.');
    const user: User = { id: Math.max(1, ...db.customers.map((customer) => Number(customer.id) || 1)) + 1, name: String(body.name).trim(), email, phone: phoneDigits, role: 'customer', created_at: new Date().toISOString() };
    db.customers.push({ ...user, orders_count: 0, total_spent_cents: 0 });
    writeDb(db);
    localStorage.setItem(TOKEN_KEY, `cardare-demo:customer:${Date.now()}`);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    result = { access_token: localStorage.getItem(TOKEN_KEY), token_type: 'bearer', user };
  } else if (pathname === '/api/catalog/store-info') {
    result = db.store;
  } else if (pathname === '/api/catalog/categories') {
    result = db.categories;
  } else if (pathname === '/api/catalog/games') {
    result = db.games;
  } else if (pathname === '/api/catalog/products') {
    let items = db.products.filter(p => p.status === 'published');
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const category = url.searchParams.get('category') || '';
    if (q) items = items.filter(p => `${p.name} ${p.description} ${p.card_number} ${p.set_name}`.toLowerCase().includes(q));
    if (category && category.toLowerCase() !== 'todos') items = items.filter(p => p.category_slug === category || p.category_name === category);
    if (url.searchParams.get('in_stock') === 'true') items = items.filter(p => p.stock_qty > 0);
    if (url.searchParams.get('featured_only') === 'true') items = items.filter(p => p.featured);
    const page = Number(url.searchParams.get('page') || 1); const pageSize = Number(url.searchParams.get('page_size') || 12);
    const total = items.length;
    result = { items: items.slice((page - 1) * pageSize, page * pageSize), total, page, page_size: pageSize, total_pages: Math.max(1, Math.ceil(total / pageSize)) };
  } else if (pathname.startsWith('/api/catalog/products/') && pathname.endsWith('/interest')) {
    const id = Number(pathname.split('/')[4]);
    const interest = { id: Date.now(), product_id: id, product_name: db.products.find(p => p.id === id)?.name || '', status: 'open', note: url.searchParams.get('note') || '', customer_name: 'Cliente demonstração', customer_email: 'cliente@cardare.demo', created_at: new Date().toISOString() };
    db.interests.push(interest); writeDb(db); result = { message: 'Interesse registrado no protótipo.' };
  } else if (pathname.startsWith('/api/catalog/products/')) {
    const key = decodeURIComponent(pathname.split('/').pop() || '');
    result = db.products.find(p => (String(p.id) === key || p.slug === key) && p.status === 'published');
    if (!result) throw new Error('Produto não encontrado.');
  } else if (pathname === '/api/admin/overview') {
    const active = db.products.filter(p => p.status !== 'archived');
    const paid = db.orders.filter(o => o.payment_status === 'approved'); result = { paid_revenue_cents: paid.reduce((sum, o) => sum + Number(o.total_cents || 0), 0), total_orders: db.orders.length, pending_orders: db.orders.filter(o => !['completed','cancelled'].includes(o.order_status)).length, active_products: active.length, low_stock_count: active.filter(p => p.stock_qty <= 3).length, low_stock_products: active.filter(p => p.stock_qty <= 3), customers_count: db.customers.filter(c => c.role !== 'admin').length, unread_messages: db.messages.reduce((sum: number, conversation: any) => sum + Number(conversation.unread_by_admin || 0), 0), open_interest_requests: db.interests.filter(i => i.status === 'open').length };
  } else if (pathname === '/api/admin/products' && method === 'GET') {
    result = [...db.products].sort((a, b) => b.id - a.id);
  } else if (pathname === '/api/admin/products' && method === 'POST') {
    if (db.products.some(p => p.sku.toLowerCase() === String(body.sku).toLowerCase())) throw new Error('Já existe um produto com este SKU.');
    const id = Math.max(0, ...db.products.map(p => p.id)) + 1;
    const category = db.categories.find(c => c.id === Number(body.category_id));
    const price = Number(body.price_cents || 0);
    const product: Product = {
      id, sku: String(body.sku || `DEMO-${id}`), name: String(body.name || 'Novo produto'), slug: `${slugify(String(body.name || 'produto'))}-${id}`,
      description: String(body.description || ''), category_id: Number(body.category_id || 1), category_name: category?.name || 'Cartas avulsas', category_slug: category?.slug || 'cartas-avulsas',
      game_id: 1, game_name: 'Pokémon TCG', price_cents: price, promo_price_cents: body.promo_price_cents == null ? null : Number(body.promo_price_cents),
      effective_price_cents: Number(body.promo_price_cents && Number(body.promo_price_cents) < price ? body.promo_price_cents : price), stock_qty: Number(body.stock_qty || 0),
      status: body.status || 'published', featured: Boolean(body.featured), tag: String(body.tag || ''), card_number: String(body.card_number || ''), set_name: String(body.set_name || ''),
      rarity: String(body.rarity || ''), condition: String(body.condition || 'Near Mint'), language: String(body.language || 'Português'), finish: String(body.finish || 'Normal'),
      condition_notes: String(body.condition_notes || ''), image_url: String(body.image_url || ''), cost_cents: Number(body.cost_cents || 0), external_tcgdex_id: String(body.external_tcgdex_id || ''), cover_gradient: 'linear-gradient(145deg,#4932a5,#a993ed)', glyph: String(body.glyph || '✦'),
    };
    db.products.push(product); writeDb(db); result = product;
  } else if (/^\/api\/admin\/products\/\d+$/.test(pathname) && method === 'PATCH') {
    const id = Number(pathname.split('/').pop()); const ix = db.products.findIndex(p => p.id === id);
    if (ix < 0) throw new Error('Produto não encontrado.');
    const merged = { ...db.products[ix], ...body } as Product;
    const cat = db.categories.find(c => c.id === merged.category_id);
    merged.category_name = cat?.name || merged.category_name; merged.category_slug = cat?.slug || merged.category_slug;
    merged.effective_price_cents = merged.promo_price_cents && merged.promo_price_cents < merged.price_cents ? merged.promo_price_cents : merged.price_cents;
    db.products[ix] = merged; writeDb(db); result = merged;
  } else if (/^\/api\/admin\/products\/\d+\/stock$/.test(pathname) && method === 'POST') {
    const id = Number(pathname.split('/')[4]);
    const product = db.products.find(p => p.id === id);
    if (!product) throw new Error('Produto não encontrado.');
    product.stock_qty = Math.max(0, Number(body.new_stock_qty || 0));
    writeDb(db); result = product;
  } else if (/^\/api\/admin\/products\/\d+\/movements$/.test(pathname)) {
    result = [];
  } else if (/^\/api\/admin\/products\/\d+$/.test(pathname) && method === 'DELETE') {
    const id = Number(pathname.split('/').pop()); db.products = db.products.filter(p => p.id !== id); writeDb(db); result = { message: 'Produto excluído definitivamente.' };
  } else if (pathname === '/api/admin/orders') {
    result = db.orders;
  } else if (pathname.startsWith('/api/admin/orders/') && method === 'PATCH') {
    const code = pathname.split('/').pop(); const order = db.orders.find(o => o.order_code === code);
    if (!order) throw new Error('Pedido não encontrado na demonstração.'); Object.assign(order, body); writeDb(db); result = order;
  } else if (pathname === '/api/admin/customers') {
    result = db.customers;
  } else if (pathname === '/api/chat/start' && method === 'POST') {
    const user = currentUser(db);
    if (!user || user.role !== 'customer') throw new Error('Entre em uma conta de cliente para iniciar uma conversa.');
    const text = String(body.message || '').trim();
    if (!text) throw new Error('Digite uma mensagem antes de enviar.');
    const subject = String(body.subject || 'Atendimento Cardare').trim().slice(0, 160);
    const productId = body.product_id ? Number(body.product_id) : null;
    const orderId = body.order_id ? Number(body.order_id) : null;
    let conversation = db.messages.find((entry: any) => entry.customer_id === user.id && entry.product_id === productId && entry.order_id === orderId);
    const now = new Date().toISOString();
    if (!conversation) {
      conversation = {
        id: Math.max(0, ...db.messages.map((entry: any) => Number(entry.id) || 0)) + 1,
        customer_id: user.id,
        customer_name: user.name,
        customer_email: user.email,
        order_id: orderId,
        order_code: orderId ? db.orders.find((order) => order.id === orderId)?.order_code || null : null,
        product_id: productId,
        product_name: productId ? db.products.find((product) => product.id === productId)?.name || null : null,
        subject,
        unread_by_admin: 0,
        unread_by_customer: 0,
        last_message: '',
        updated_at: now,
        messages: [],
      };
      db.messages.push(conversation);
    }
    conversation.messages.push({ id: Date.now(), sender_id: user.id, sender_role: 'customer', sender_name: user.name, body: text.slice(0, 1500), created_at: now });
    conversation.last_message = text.slice(0, 1500);
    conversation.updated_at = now;
    conversation.unread_by_admin = Number(conversation.unread_by_admin || 0) + 1;
    conversation.unread_by_customer = 0;
    writeDb(db); result = conversation;
  } else if (pathname === '/api/chat/admin/inbox') {
    if (currentUser(db)?.role !== 'admin') throw new Error('Apenas o administrador pode abrir a caixa de entrada.');
    result = db.messages;
  } else if (pathname === '/api/admin/interest-requests' && method === 'GET') {
    result = db.interests;
  } else if (/^\/api\/admin\/interest-requests\/\d+$/.test(pathname) && method === 'PATCH') {
    const id = Number(pathname.split('/').pop());
    const interest = db.interests.find(i => i.id === id);
    if (!interest) throw new Error('Solicitação não encontrada.');
    interest.status = url.searchParams.get('status_value') || 'resolved';
    writeDb(db); result = { message: 'Solicitação atualizada no protótipo.' };
  } else if (pathname === '/api/payments/manual/admin/review' && method === 'GET') {
    result = db.orders.flatMap(order => (order.payments || []).filter((p: any) => p.kind === 'intent' && (p.status === 'proof_submitted' || (p.method === 'card_on_delivery' && p.status === 'awaiting_payment'))).map((p: any) => ({ ...p, order_total_cents: order.total_cents }))); 
  } else if (pathname === '/api/payments/manual/settings' && method === 'GET') {
    result = db.manualSettings;
  } else if (pathname === '/api/payments/manual/settings' && method === 'PUT') {
    db.manualSettings = { ...db.manualSettings, ...body }; writeDb(db); result = db.manualSettings;
  } else if (pathname === '/api/payments/manual/intent' && method === 'POST') {
    const order = db.orders.find(o => o.order_code === body.order_code);
    if (!order) throw new Error('Pedido não encontrado.');
    order.payments = order.payments || [];
    const existing = order.payments.find((p: any) => p.kind === 'intent');
    if (existing && ['pix','card_on_delivery'].includes(existing.method) && existing.status === 'awaiting_payment' && Date.now() - new Date(existing.created_at).getTime() < 30 * 60 * 1000) { existing.method = body.method || 'pix'; writeDb(db); result = existing;
    } else {
    const intent = { id: Date.now(), order_code: order.order_code, customer_name: order.customer_name, customer_email: order.customer_email, method: body.method || 'pix', kind: 'intent', status: 'awaiting_payment', amount_cents: order.total_cents, external_url: '', proof_reference: '', proof_file_data: '', customer_note: '', admin_note: '', created_at: new Date().toISOString(), reviewed_at: null };
    order.payments = order.payments.filter((p: any) => p.kind !== 'intent');
    order.payments.push(intent); writeDb(db); result = intent; }
  } else if (pathname.startsWith('/api/payments/manual/my/')) {
    const code = decodeURIComponent(pathname.split('/').pop() || '');
    const order = db.orders.find(o => o.order_code === code);
    if (!order) throw new Error('Pedido não encontrado neste navegador.');
    result = { order_code: order.order_code, total_cents: order.total_cents, payment_status: order.payment_status, settings: db.manualSettings, payments: order.payments || [] };
  } else if (pathname === '/api/payments/manual/proof' && method === 'POST') {
    const order = db.orders.find(o => o.order_code === body.order_code);
    if (!order) throw new Error('Pedido não encontrado.');
    const intent = (order.payments || []).find((p: any) => p.kind === 'intent');
    if (!intent) throw new Error('A intenção de pagamento ainda não foi criada.');
    intent.status = 'proof_submitted'; intent.amount_cents = Number(body.amount_cents || 0); intent.proof_reference = String(body.proof_reference || ''); intent.proof_file_data = String(body.proof_file_data || ''); intent.customer_note = String(body.customer_note || '');
    writeDb(db); result = intent;
  } else if (pathname.startsWith('/api/payments/manual/admin/') && method === 'POST') {
    const id = Number(pathname.split('/')[5]);
    const order = db.orders.find(o => (o.payments || []).some((p: any) => p.id === id));
    const payment = order?.payments?.find((p: any) => p.id === id);
    if (!order || !payment) throw new Error('Confirmação não encontrada.');
    if (payment.status !== 'proof_submitted' && !(payment.method === 'card_on_delivery' && payment.status === 'awaiting_payment')) throw new Error('Este pagamento não está aguardando conferência.');
    payment.status = body.approved ? 'approved' : 'rejected'; payment.admin_note = String(body.admin_note || ''); payment.reviewed_at = new Date().toISOString();
    if (body.approved) { order.payment_status = 'approved'; order.order_status = 'confirmed'; }
    writeDb(db); result = { payment, order_payment_status: order.payment_status };
  } else if (pathname === '/api/payments/manual/link' && method === 'POST') {
    const order = db.orders.find(o => o.order_code === body.order_code);
    if (!order) throw new Error('Pedido não encontrado.');
    order.payments = order.payments || [];
    const payment = { id: Date.now(), order_code: order.order_code, customer_name: order.customer_name, customer_email: order.customer_email, method: 'card_link', kind: 'payment_link', status: 'link_sent', amount_cents: order.total_cents, external_url: String(body.external_url || ''), proof_reference: '', customer_note: String(body.message || ''), admin_note: '', created_at: new Date().toISOString(), reviewed_at: null };
    order.payments.push(payment); writeDb(db); result = { payment, message: 'Link salvo no protótipo local.' };
  } else if (pathname === '/api/admin/store-settings' && method === 'PATCH') {
    db.store = { ...db.store, ...body }; writeDb(db); result = { message: 'Dados da loja salvos neste navegador.' };
  } else if (pathname === '/api/admin/tcgdex/search') {
    const url = new URL('https://api.tcgdex.net/v2/pt/cards');
    const term = new URLSearchParams(window.location.search).get('q') || '';
    url.searchParams.set('name', term.trim()); url.searchParams.set('pagination:itemsPerPage', '60');
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error('TCGdex não respondeu. Tente novamente.');
    let rows = await res.json() as any[];
    if (!Array.isArray(rows) || !rows.length) {
      const fallback = new URL('https://api.tcgdex.net/v2/en/cards'); fallback.searchParams.set('name', term.trim()); fallback.searchParams.set('pagination:itemsPerPage', '60');
      const second = await fetch(fallback.toString()); if (second.ok) rows = await second.json() as any[];
    }
    result = { results: (Array.isArray(rows) ? rows : []).map((card: any) => ({ tcgdex_id: card.id, tcgdex_lang: 'pt', name: card.name, local_id: String(card.localId || ''), set_hint: String(card.id || '').split('-')[0].toUpperCase(), rarity: '', reference_preview: card.image ? `${card.image.replace(/\/$/, '')}/low.webp` : '', image_url: card.image ? `${card.image.replace(/\/$/, '')}/high.webp` : '' })) };
  } else if (pathname.startsWith('/api/admin/tcgdex/card/')) {
    const cardId = decodeURIComponent(pathname.split('/').pop() || '');
    const lang = new URLSearchParams(window.location.search).get('lang') || 'pt';
    let res = await fetch(`https://api.tcgdex.net/v2/${lang}/cards/${encodeURIComponent(cardId)}`);
    if (!res.ok) res = await fetch(`https://api.tcgdex.net/v2/en/cards/${encodeURIComponent(cardId)}`);
    if (!res.ok) throw new Error('Não foi possível carregar os detalhes da carta.');
    result = { card: await res.json() };
  } else if (pathname === '/api/shipping/quote') {
    throw new Error('Cotação automática requer o backend conectado e MELHOR_ENVIO_TOKEN configurado.');
  } else if (pathname === '/api/admin/sealed-products/search') {
    throw new Error('A busca de produtos lacrados precisa do backend conectado e das credenciais SCRYDEX_API_KEY e SCRYDEX_TEAM_ID configuradas. O modo demonstração continua funcionando para cadastro manual e TCG Finder.');
  } else if (pathname === '/api/admin/account' && method === 'POST') {
    const admin = currentUser(db);
    if (!admin) throw new Error('Apenas o administrador pode alterar as credenciais.');
    if (body.current_password !== db.adminPassword) throw new Error('Senha atual incorreta.');
    const nextEmail = String(body.email || db.adminEmail).trim().toLowerCase();
    const nextPassword = String(body.new_password || '');
    if (!nextEmail.includes('@')) throw new Error('Informe um e-mail válido.');
    if (nextPassword && nextPassword.length < 8) throw new Error('A nova senha precisa ter pelo menos 8 caracteres.');
    db.adminEmail = nextEmail; if (nextPassword) db.adminPassword = nextPassword;
    writeDb(db); result = demoUser(db.adminEmail);
  } else if (pathname === '/api/orders' && method === 'POST') {
    const code = `DEMO-${String(Date.now()).slice(-6)}`;
    const orderItems = (Array.isArray(body.items) ? body.items : []).map((entry: any, index: number) => {
      const product = db.products.find(p => p.id === Number(entry.product_id));
      const quantity = Math.max(1, Number(entry.quantity || 1));
      if (!product) return null;
      const unitPrice = Number(product.effective_price_cents || product.price_cents || 0);
      return { id: index + 1, product_id: product.id, product_name: product.name, sku: product.sku, category: product.category_name, condition: product.condition, language: product.language, finish: product.finish, unit_price_cents: unitPrice, unit_cost_cents: Number(product.cost_cents || 0), quantity, subtotal_cents: unitPrice * quantity };
    }).filter(Boolean);
    if (orderItems.length === 0) throw new Error('Adicione ao menos um produto válido ao pedido.');
    const subtotal = orderItems.reduce((sum: number, item: any) => sum + item.subtotal_cents, 0);
    const fulfillment = body.fulfillment_type || 'pickup';
    const shipping = fulfillment === 'local_delivery' ? Number(db.store.local_delivery_fee_cents || 0) : fulfillment === 'national_shipping' ? Number(db.store.national_shipping_fee_cents || 0) : 0;
    const user = currentUser(db);
    const order = { id: db.orders.length + 1, order_code: code, customer_name: user?.name || 'Cliente demonstração', customer_email: user?.email || 'cliente@cardare.demo', payment_status: 'pending', order_status: 'awaiting_payment', subtotal_cents: subtotal, shipping_cents: shipping, total_cents: subtotal + shipping, fulfillment_type: fulfillment, shipping_address: body.shipping_address || {}, tracking_code: '', customer_note: body.customer_note || '', created_at: new Date().toISOString(), items: orderItems, payments: [] };
    db.orders.push(order); writeDb(db); result = order;
  } else if (pathname === '/api/orders/my') {
    const user = currentUser(db);
    result = db.orders.filter(o => !user || o.customer_email === user.email);
  } else if (pathname.startsWith('/api/orders/')) {
    const code = decodeURIComponent(pathname.split('/').pop() || '');
    result = db.orders.find(o => o.order_code === code);
    if (!result) throw new Error('Pedido não encontrado neste navegador.');
  } else if (pathname === '/api/chat/my') {
    const user = currentUser(db);
    result = user?.role === 'customer' ? db.messages.filter((conversation: any) => conversation.customer_id === user.id) : [];
    if (user?.role === 'customer') {
      result.forEach((conversation: any) => { conversation.unread_by_customer = 0; });
      writeDb(db);
    }
  } else if (/^\/api\/chat\/\d+\/messages$/.test(pathname) && method === 'POST') {
    const user = currentUser(db);
    const id = Number(pathname.split('/')[3]);
    const conversation = db.messages.find((entry: any) => entry.id === id);
    if (!user || !conversation) throw new Error('Conversa não encontrada.');
    if (user.role !== 'admin' && conversation.customer_id !== user.id) throw new Error('Você não tem acesso a esta conversa.');
    const text = String(body.body || '').trim();
    if (!text) throw new Error('Digite uma mensagem antes de enviar.');
    const now = new Date().toISOString();
    const isAdmin = user.role === 'admin';
    conversation.messages.push({ id: Date.now(), sender_id: user.id, sender_role: isAdmin ? 'admin' : 'customer', sender_name: isAdmin ? 'Equipe Cardare' : user.name, body: text.slice(0, 1500), created_at: now });
    conversation.last_message = text.slice(0, 1500);
    conversation.updated_at = now;
    if (isAdmin) { conversation.unread_by_customer = Number(conversation.unread_by_customer || 0) + 1; conversation.unread_by_admin = 0; }
    else { conversation.unread_by_admin = Number(conversation.unread_by_admin || 0) + 1; conversation.unread_by_customer = 0; }
    writeDb(db); result = conversation;
  } else if (/^\/api\/chat\/\d+$/.test(pathname) && method === 'GET') {
    const user = currentUser(db);
    const id = Number(pathname.split('/').pop());
    const conversation = db.messages.find((entry: any) => entry.id === id);
    if (!user || !conversation) throw new Error('Conversa não encontrada.');
    if (user.role !== 'admin' && conversation.customer_id !== user.id) throw new Error('Você não tem acesso a esta conversa.');
    if (user.role === 'admin') conversation.unread_by_admin = 0;
    else conversation.unread_by_customer = 0;
    writeDb(db); result = conversation;
  } else if (pathname === '/api/auth/forgot-password') {
    result = { message: 'Recuperação de senha não é enviada no modo demonstração.' };
  } else if (pathname === '/api/auth/reset-password') {
    throw new Error('A redefinição de senha não está disponível no protótipo local.');
  } else {
    throw new Error(`Este recurso (${pathname}) precisa do backend conectado. No protótipo local, as telas principais e o catálogo ficam salvos neste navegador.`);
  }

  return result as T;
}
