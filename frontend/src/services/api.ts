import { demoRequest } from './demoApi';
import {
  Category,
  Conversation,
  Game,
  Order,
  Product,
  ProductListResponse,
  StoreInfo,
  User,
  ManualPayment,
  ManualPaymentSettings,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '';

export function formatBRL(cents: number): string {
  return (Number(cents || 0) / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('cardare_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    if (!res.ok) {
      const raw = await res.text();
      let parsed: any = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch { /* proxy Vite sem backend costuma devolver texto */ }
      if (res.status >= 500 && !parsed) return demoRequest<T>(path, options);
      const detail = parsed?.detail
        ? (typeof parsed.detail === 'string' ? parsed.detail : JSON.stringify(parsed.detail))
        : 'Ocorreu um erro na comunicação com o servidor.';
      throw new Error(detail);
    }
    const raw = await res.text();
    try { return JSON.parse(raw) as T; }
    catch { return demoRequest<T>(path, options); }
  } catch (error) {
    // O npm start inicia um protótipo local sem exigir Python ou Supabase.
    // Só usa o armazenamento local quando a API não está disponível ou o Vite devolve o index.html para /api.
    if (error instanceof TypeError || error instanceof SyntaxError) return demoRequest<T>(path, options);
    throw error;
  }
}

export const api = {
  // Auth
  register: (data: { name: string; email: string; password: string; phone?: string }) =>
    request<{ access_token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  login: (data: { email: string; password: string }) =>
    request<{ access_token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  me: () => request<User>('/api/auth/me'),
  updateProfile: (data: { name: string; phone: string }) =>
    request<User>('/api/auth/me', { method: 'PATCH', body: JSON.stringify(data) }),
  forgotPassword: (email: string) =>
    request<{ message: string; demo_reset_token?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, new_password: string) =>
    request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, new_password }),
    }),

  // Catalog
  getStoreInfo: () => request<StoreInfo>('/api/catalog/store-info'),
  getCategories: () => request<Category[]>('/api/catalog/categories'),
  getGames: () => request<Game[]>('/api/catalog/games'),
  getProducts: (params: Record<string, string | number | boolean | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== false) {
        qs.set(k, String(v));
      }
    });
    return request<ProductListResponse>(`/api/catalog/products?${qs.toString()}`);
  },
  getProduct: (slugOrId: string) => request<Product>(`/api/catalog/products/${slugOrId}`),
  registerInterest: (productId: number, note = '') =>
    request<{ message: string }>(`/api/catalog/products/${productId}/interest?note=${encodeURIComponent(note)}`, {
      method: 'POST',
    }),

  // Orders & Payments
  createOrder: (payload: {
    items: { product_id: number; quantity: number }[];
    fulfillment_type: 'pickup' | 'local_delivery' | 'national_shipping';
    shipping_address?: Record<string, string>;
    customer_note?: string;
    shipping_service_id?: number | null;
  }) => request<Order>('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getMyOrders: () => request<Order[]>('/api/orders/my'),
  getOrder: (orderCode: string) => request<Order>(`/api/orders/${orderCode}`),
  getManualPaymentSettings: () => request<ManualPaymentSettings>('/api/payments/manual/settings'),
  createManualPaymentIntent: (order_code: string, method: 'pix' | 'card_on_delivery') =>
    request<ManualPayment>('/api/payments/manual/intent', {
      method: 'POST', body: JSON.stringify({ order_code, method }),
    }),
  getMyManualPayment: (order_code: string) =>
    request<{ order_code: string; total_cents: number; payment_status: string; settings: ManualPaymentSettings; payments: ManualPayment[] }>(`/api/payments/manual/my/${order_code}`),
  submitManualPaymentProof: (data: { order_code: string; amount_cents: number; proof_reference: string; proof_file_data?: string; customer_note?: string }) =>
    request<ManualPayment>('/api/payments/manual/proof', { method: 'POST', body: JSON.stringify(data) }),
  adminManualPaymentReview: () => request<ManualPayment[]>('/api/payments/manual/admin/review'),
  adminUpdateManualPaymentSettings: (data: ManualPaymentSettings) =>
    request<ManualPaymentSettings>('/api/payments/manual/settings', { method: 'PUT', body: JSON.stringify(data) }),
  adminCreateManualPaymentLink: (data: { order_code: string; external_url: string; message?: string }) =>
    request<{ payment: ManualPayment; message: string }>('/api/payments/manual/link', { method: 'POST', body: JSON.stringify(data) }),
  adminReviewManualPayment: (id: number, approved: boolean, admin_note = '') =>
    request<{ payment: ManualPayment; order_payment_status: string }>(`/api/payments/manual/admin/${id}/review`, {
      method: 'POST', body: JSON.stringify({ approved, admin_note }),
    }),


  // Chat
  getMyConversations: () => request<Conversation[]>('/api/chat/my'),
  startConversation: (payload: {
    subject: string;
    product_id?: number;
    order_id?: number;
    message: string;
  }) => request<Conversation>('/api/chat/start', { method: 'POST', body: JSON.stringify(payload) }),
  getConversation: (id: number) => request<Conversation>(`/api/chat/${id}`),
  sendMessage: (id: number, body: string) =>
    request<Conversation>(`/api/chat/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),
  sendImageMessage: async (id: number, file: File, body = '') => {
    const token = localStorage.getItem('cardare_token');
    const formData = new FormData();
    formData.append('file', file);
    if (body) formData.append('body', body);

    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${API_BASE}/api/chat/${id}/messages/image`, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (!response.ok) {
      const raw = await response.text();
      let parsed: { detail?: string } | null = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch { /* resposta não JSON */ }
      throw new Error(parsed?.detail || 'Não foi possível enviar a imagem.');
    }
    try {
      return await response.json() as Conversation;
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error('A API retornou uma resposta inválida ao enviar a imagem.');
      }
      throw error;
    }
  },

  // Admin
  adminOverview: () =>
    request<{
      paid_revenue_cents: number;
      total_orders: number;
      pending_orders: number;
      active_products: number;
      low_stock_count: number;
      low_stock_products: Product[];
      customers_count: number;
      unread_messages: number;
      open_interest_requests: number;
    }>('/api/admin/overview'),
  adminProducts: () => request<Product[]>('/api/admin/products'),
  adminCreateProduct: (data: Record<string, unknown>) =>
    request<Product>('/api/admin/products', { method: 'POST', body: JSON.stringify(data) }),
  adminUpdateProduct: (id: number, data: Record<string, unknown>) =>
    request<Product>(`/api/admin/products/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  adminAdjustStock: (id: number, new_stock_qty: number, note: string) =>
    request<Product>(`/api/admin/products/${id}/stock`, {
      method: 'POST',
      body: JSON.stringify({ new_stock_qty, note }),
    }),
  adminArchiveProduct: (id: number) =>
    request<{ message: string }>(`/api/admin/products/${id}`, { method: 'DELETE' }),
  adminProductMovements: (id: number) =>
    request<
      {
        id: number;
        delta_qty: number;
        previous_qty: number;
        new_qty: number;
        reason: string;
        reference_id: string;
        actor_name: string;
        note: string;
        created_at: string;
      }[]
    >(`/api/admin/products/${id}/movements`),
  adminOrders: () => request<Order[]>('/api/admin/orders'),
  adminUpdateOrder: (
    orderCode: string,
    data: { order_status: string; tracking_code?: string; admin_note?: string }
  ) => request<Order>(`/api/admin/orders/${orderCode}`, { method: 'PATCH', body: JSON.stringify(data) }),
  adminCustomers: () =>
    request<
      {
        id: number;
        name: string;
        email: string;
        phone: string;
        role: string;
        orders_count: number;
        total_spent_cents: number;
        created_at: string;
      }[]
    >('/api/admin/customers'),
  adminInbox: () => request<Conversation[]>('/api/chat/admin/inbox'),
  adminInterestRequests: () =>
    request<
      {
        id: number;
        product_id: number;
        product_name: string;
        product_sku: string;
        customer_name: string;
        customer_email: string;
        status: string;
        note: string;
        created_at: string;
      }[]
    >('/api/admin/interest-requests'),
  adminResolveInterest: (id: number, status_value = 'resolved') =>
    request<{ message: string }>(`/api/admin/interest-requests/${id}?status_value=${status_value}`, {
      method: 'PATCH',
    }),
  adminUpdateStoreSettings: (data: Partial<StoreInfo>) =>
    request<{ message: string }>('/api/admin/store-settings', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  adminSearchTcgdex: (q: string) => request<{ results: Array<{ tcgdex_id: string; tcgdex_lang: string; name: string; local_id: string; set_hint: string; rarity: string; reference_preview: string; image_url: string }> }>(`/api/admin/tcgdex/search?q=${encodeURIComponent(q.trim())}&lang=pt`),
  adminSearchSealedProducts: (q: string) => request<{
    results: Array<{
      product_id: string;
      sku: string;
      name: string;
      kind: string;
      set_name: string;
      set_code: string;
      image_url: string;
      release_date: string | null;
      pack_count: number | null;
      languages: string[];
    }>;
    total_count: number;
  }>(`/api/admin/sealed-products/search?q=${encodeURIComponent(q.trim())}`),
  getTcgdexCardDetail: async (cardId: string, language = 'pt') => {
    const payload = await request<{ card: any }>(`/api/admin/tcgdex/card/${encodeURIComponent(cardId)}?lang=${language}`);
    const detail = payload.card;
    const description = [detail?.description, detail?.effect,
      ...(Array.isArray(detail?.abilities) ? detail.abilities.map((a: any) => `${a.name || ''}: ${a.effect || ''}`) : []),
      ...(Array.isArray(detail?.attacks) ? detail.attacks.map((a: any) => `${a.name || ''}${a.damage ? ` (${a.damage})` : ''}: ${a.effect || ''}`) : []),
    ].filter(Boolean).join('\n\n');
    return { id: detail.id as string, name: detail.name as string, localId: String(detail.localId ?? ''),
      setName: detail.set?.name || '', rarity: detail.rarity || '', category: detail.category || '',
      description: description || `Carta Pokémon TCG ${detail.name}.`,
      finish: detail.variants?.holo ? 'Holo' : detail.variants?.reverse ? 'Reverse Holo' : 'Normal',
      image_url: detail.image ? `${String(detail.image).replace(/\/$/, '')}/high.webp` : '' };
  },
  quoteShipping: (toZipCode: string, products?: Array<{ id: string; width: number; height: number; length: number; weight: number; insurance_value: number; quantity: number }>) =>
    request<{ provider: string; quotes: Array<{ id: number; name: string; company?: string; price: string; delivery_time: number }> }>('/api/shipping/quote', {
      method: 'POST', body: JSON.stringify({ to_zip_code: toZipCode, products }),
    }),
  adminUpdateAccount: (data: { current_password: string; email: string; new_password?: string }) =>
    request<User>('/api/admin/account', { method: 'POST', body: JSON.stringify(data) }),
};
