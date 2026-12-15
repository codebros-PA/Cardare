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
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = 'Ocorreu um erro na comunicação com o servidor.';
    try {
      const errData = await res.json();
      if (errData?.detail) {
        detail = typeof errData.detail === 'string' ? errData.detail : JSON.stringify(errData.detail);
      }
    } catch {
      // ignora erro de parse
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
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
  }) => request<Order>('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getMyOrders: () => request<Order[]>('/api/orders/my'),
  getOrder: (orderCode: string) => request<Order>(`/api/orders/${orderCode}`),
  getManualPaymentSettings: () => request<ManualPaymentSettings>('/api/payments/manual/settings'),
  createManualPaymentIntent: (order_code: string, method: 'pix' | 'card_link') =>
    request<ManualPayment>('/api/payments/manual/intent', {
      method: 'POST', body: JSON.stringify({ order_code, method }),
    }),
  getMyManualPayment: (order_code: string) =>
    request<{ order_code: string; total_cents: number; payment_status: string; settings: ManualPaymentSettings; payments: ManualPayment[] }>(`/api/payments/manual/my/${order_code}`),
  submitManualPaymentProof: (data: { order_code: string; amount_cents: number; proof_reference: string; customer_note?: string }) =>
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
  adminSearchTcgdex: (q: string) =>
    request<{
      results: {
        tcgdex_id: string;
        name: string;
        local_id: string;
        set_hint: string;
        reference_preview: string;
      }[];
    }>(`/api/admin/tcgdex/search?q=${encodeURIComponent(q)}`),
};
