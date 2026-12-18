export type UserRole = 'customer' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
  subtitle: string;
  sort_order: number;
}

export interface Game {
  id: number;
  name: string;
  slug: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  description: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  game_id: number;
  game_name: string;
  price_cents: number;
  cost_cents?: number;
  promo_price_cents: number | null;
  effective_price_cents: number;
  stock_qty: number;
  status: 'draft' | 'published' | 'paused' | 'archived';
  featured: boolean;
  tag: string;
  card_number: string;
  set_name: string;
  rarity: string;
  condition: string;
  language: string;
  finish: string;
  condition_notes: string;
  image_url: string;
  external_tcgdex_id?: string;
  cover_gradient: string;
  glyph: string;
}

export interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  id: number;
  product_id: number | null;
  product_name: string;
  sku: string;
  category: string;
  condition: string;
  language: string;
  finish: string;
  unit_price_cents: number;
  unit_cost_cents?: number;
  quantity: number;
  subtotal_cents: number;
}

export interface OrderPayment {
  id: number;
  provider: string;
  status: string;
  payment_method: string;
  checkout_url: string;
  amount_cents: number;
}

export interface Order {
  id: number;
  order_code: string;
  customer_name: string;
  customer_email: string;
  payment_status: 'pending' | 'in_process' | 'approved' | 'rejected' | 'cancelled' | 'refunded';
  order_status:
    | 'awaiting_payment'
    | 'confirmed'
    | 'preparing'
    | 'ready_for_pickup'
    | 'shipped'
    | 'completed'
    | 'cancelled';
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  fulfillment_type: 'pickup' | 'local_delivery' | 'national_shipping';
  shipping_address: Record<string, string>;
  tracking_code: string;
  customer_note: string;
  created_at: string;
  items: OrderItem[];
  payments: OrderPayment[];
}

export interface ChatMessage {
  id: number;
  sender_id: number;
  sender_role: 'customer' | 'admin';
  sender_name: string;
  body: string;
  image_url?: string | null;
  created_at: string;
}

export interface Conversation {
  id: number;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  order_id: number | null;
  order_code: string | null;
  product_id: number | null;
  product_name: string | null;
  subject: string;
  unread_by_admin: number;
  unread_by_customer: number;
  last_message: string;
  updated_at: string;
  messages?: ChatMessage[];
}

export interface StoreInfo {
  store_name: string;
  tagline: string;
  legal_name: string;
  cnpj: string;
  address_line: string;
  access_instructions: string;
  opening_hours: string;
  whatsapp_number: string;
  whatsapp_display: string;
  instagram_handle: string;
  contact_email: string;
  maps_url: string;
  pickup_enabled: boolean;
  pickup_instructions: string;
  local_delivery_enabled: boolean;
  local_delivery_fee_cents: number;
  national_shipping_enabled: boolean;
  national_shipping_fee_cents: number;
  about_heading?: string;
  about_intro?: string;
  about_story?: string;
  owner_name?: string;
  owner_role?: string;
  owner_bio?: string;
  owner_photo_url?: string;
  owner_quote?: string;
  owner_highlights?: string;
}


export interface ManualPaymentSettings {
  pix_key: string;
  pix_key_type: string;
  beneficiary_name: string;
  bank_name: string;
  pix_instructions: string;
}

export interface ManualPayment {
  id: number;
  order_code: string;
  customer_name: string;
  customer_email: string;
  method: 'pix' | 'card_link' | 'card_on_delivery' | 'transfer' | 'cash';
  kind: 'intent' | 'proof' | 'payment_link';
  status: string;
  amount_cents: number;
  external_url: string;
  proof_reference: string;
  proof_file_data?: string;
  customer_note: string;
  admin_note: string;
  created_at: string;
  reviewed_at: string | null;
  order_total_cents?: number;
}
