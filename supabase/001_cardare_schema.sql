-- CARDARE TCG SHOP — esquema PostgreSQL para Supabase
-- Cole este arquivo no Supabase > SQL Editor e execute UMA vez.
-- A API FastAPI conecta pelo DATABASE_URL; o navegador não acessa as tabelas diretamente.
-- RLS fica ativado sem políticas públicas: o acesso passa pelo backend autenticado.

BEGIN;

CREATE TABLE IF NOT EXISTS categories (
	id SERIAL NOT NULL, 
	name VARCHAR(80) NOT NULL, 
	slug VARCHAR(80) NOT NULL, 
	icon VARCHAR(20), 
	subtitle VARCHAR(120), 
	sort_order INTEGER, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS games (
	id SERIAL NOT NULL, 
	name VARCHAR(80) NOT NULL, 
	slug VARCHAR(80) NOT NULL, 
	active BOOLEAN, 
	PRIMARY KEY (id), 
	UNIQUE (name), 
	UNIQUE (slug)
);

CREATE TABLE IF NOT EXISTS manual_payment_settings (
	id SERIAL NOT NULL, 
	pix_key VARCHAR(180), 
	pix_key_type VARCHAR(40), 
	beneficiary_name VARCHAR(160), 
	bank_name VARCHAR(120), 
	pix_instructions TEXT, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS payment_events (
	id SERIAL NOT NULL, 
	provider VARCHAR(40) NOT NULL, 
	event_id VARCHAR(160) NOT NULL, 
	event_type VARCHAR(80) NOT NULL, 
	resource_id VARCHAR(120), 
	payload_json TEXT, 
	processed_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS roles (
	id SERIAL NOT NULL, 
	name VARCHAR(40) NOT NULL, 
	description VARCHAR(255), 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS store_settings (
	id SERIAL NOT NULL, 
	store_name VARCHAR(120), 
	tagline VARCHAR(180), 
	legal_name VARCHAR(180), 
	cnpj VARCHAR(40), 
	address_line VARCHAR(255), 
	access_instructions TEXT, 
	opening_hours VARCHAR(255), 
	whatsapp_number VARCHAR(40), 
	whatsapp_display VARCHAR(40), 
	instagram_handle VARCHAR(80), 
	contact_email VARCHAR(140), 
	maps_url VARCHAR(500), 
	pickup_enabled BOOLEAN, 
	pickup_instructions TEXT, 
	local_delivery_enabled BOOLEAN, 
	local_delivery_fee_cents INTEGER, 
	national_shipping_enabled BOOLEAN, 
	national_shipping_fee_cents INTEGER, 
	about_heading VARCHAR(180), 
	about_intro TEXT, 
	about_story TEXT, 
	owner_name VARCHAR(120), 
	owner_role VARCHAR(120), 
	owner_bio TEXT, 
	owner_photo_url TEXT, 
	owner_quote VARCHAR(300), 
	owner_highlights TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS products (
	id SERIAL NOT NULL, 
	sku VARCHAR(64) NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	slug VARCHAR(220) NOT NULL, 
	description TEXT, 
	category_id INTEGER NOT NULL, 
	game_id INTEGER NOT NULL, 
	price_cents INTEGER NOT NULL, 
	cost_cents INTEGER NOT NULL, 
	promo_price_cents INTEGER, 
	stock_qty INTEGER NOT NULL, 
	status VARCHAR(24) NOT NULL, 
	featured BOOLEAN NOT NULL, 
	tag VARCHAR(40), 
	card_number VARCHAR(40), 
	set_name VARCHAR(120), 
	rarity VARCHAR(60), 
	condition VARCHAR(40), 
	language VARCHAR(40), 
	finish VARCHAR(40), 
	condition_notes TEXT, 
	external_tcgdex_id VARCHAR(80), 
	image_url TEXT, 
	cover_gradient VARCHAR(160), 
	glyph VARCHAR(10), 
	weight_grams INTEGER, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(category_id) REFERENCES categories (id), 
	FOREIGN KEY(game_id) REFERENCES games (id)
);

CREATE TABLE IF NOT EXISTS users (
	id SERIAL NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	email VARCHAR(180) NOT NULL, 
	phone VARCHAR(40), 
	password_hash VARCHAR(255) NOT NULL, 
	role_id INTEGER NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	reset_token VARCHAR(120), 
	reset_token_expires TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(role_id) REFERENCES roles (id)
);

CREATE TABLE IF NOT EXISTS addresses (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	label VARCHAR(60), 
	recipient_name VARCHAR(120) NOT NULL, 
	zip_code VARCHAR(20) NOT NULL, 
	street VARCHAR(180) NOT NULL, 
	number VARCHAR(30) NOT NULL, 
	complement VARCHAR(120), 
	neighborhood VARCHAR(120) NOT NULL, 
	city VARCHAR(120) NOT NULL, 
	state VARCHAR(10) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS inventory_movements (
	id SERIAL NOT NULL, 
	product_id INTEGER NOT NULL, 
	delta_qty INTEGER NOT NULL, 
	previous_qty INTEGER NOT NULL, 
	new_qty INTEGER NOT NULL, 
	reason VARCHAR(80) NOT NULL, 
	reference_id VARCHAR(80), 
	actor_user_id INTEGER, 
	note VARCHAR(255), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(product_id) REFERENCES products (id), 
	FOREIGN KEY(actor_user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS orders (
	id SERIAL NOT NULL, 
	order_code VARCHAR(32) NOT NULL, 
	user_id INTEGER NOT NULL, 
	payment_status VARCHAR(32) NOT NULL, 
	order_status VARCHAR(32) NOT NULL, 
	subtotal_cents INTEGER NOT NULL, 
	shipping_cents INTEGER NOT NULL, 
	total_cents INTEGER NOT NULL, 
	fulfillment_type VARCHAR(32) NOT NULL, 
	shipping_address_snapshot TEXT, 
	tracking_code VARCHAR(80), 
	customer_note TEXT, 
	admin_note TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS product_images (
	id SERIAL NOT NULL, 
	product_id INTEGER NOT NULL, 
	url VARCHAR(500) NOT NULL, 
	alt_text VARCHAR(200), 
	is_primary BOOLEAN, 
	PRIMARY KEY (id), 
	FOREIGN KEY(product_id) REFERENCES products (id)
);

CREATE TABLE IF NOT EXISTS product_interest_requests (
	id SERIAL NOT NULL, 
	product_id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	status VARCHAR(24) NOT NULL, 
	note VARCHAR(255), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_interest_product_user UNIQUE (product_id, user_id), 
	FOREIGN KEY(product_id) REFERENCES products (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS product_variants (
	id SERIAL NOT NULL, 
	product_id INTEGER NOT NULL, 
	sku VARCHAR(64) NOT NULL, 
	condition VARCHAR(40), 
	language VARCHAR(40), 
	finish VARCHAR(40), 
	price_cents INTEGER NOT NULL, 
	stock_qty INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(product_id) REFERENCES products (id), 
	UNIQUE (sku)
);

CREATE TABLE IF NOT EXISTS conversations (
	id SERIAL NOT NULL, 
	customer_id INTEGER NOT NULL, 
	order_id INTEGER, 
	product_id INTEGER, 
	subject VARCHAR(160), 
	unread_by_admin INTEGER NOT NULL, 
	unread_by_customer INTEGER NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(customer_id) REFERENCES users (id), 
	FOREIGN KEY(order_id) REFERENCES orders (id), 
	FOREIGN KEY(product_id) REFERENCES products (id)
);

CREATE TABLE IF NOT EXISTS inventory_reservations (
	id SERIAL NOT NULL, 
	order_id INTEGER NOT NULL, 
	product_id INTEGER NOT NULL, 
	quantity INTEGER NOT NULL, 
	status VARCHAR(24) NOT NULL, 
	expires_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(order_id) REFERENCES orders (id), 
	FOREIGN KEY(product_id) REFERENCES products (id)
);

CREATE TABLE IF NOT EXISTS manual_payments (
	id SERIAL NOT NULL, 
	order_id INTEGER NOT NULL, 
	customer_id INTEGER NOT NULL, 
	created_by_id INTEGER, 
	reviewed_by_id INTEGER, 
	method VARCHAR(32) NOT NULL, 
	kind VARCHAR(32) NOT NULL, 
	status VARCHAR(32) NOT NULL, 
	amount_cents INTEGER NOT NULL, 
	external_url VARCHAR(600), 
	proof_reference VARCHAR(180), 
	customer_note VARCHAR(1000), 
	proof_file_data TEXT, 
	admin_note VARCHAR(1000), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	reviewed_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(order_id) REFERENCES orders (id), 
	FOREIGN KEY(customer_id) REFERENCES users (id), 
	FOREIGN KEY(created_by_id) REFERENCES users (id), 
	FOREIGN KEY(reviewed_by_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS order_items (
	id SERIAL NOT NULL, 
	order_id INTEGER NOT NULL, 
	product_id INTEGER, 
	product_name_snapshot VARCHAR(200) NOT NULL, 
	sku_snapshot VARCHAR(64) NOT NULL, 
	category_snapshot VARCHAR(80), 
	condition_snapshot VARCHAR(40), 
	language_snapshot VARCHAR(40), 
	finish_snapshot VARCHAR(40), 
	unit_price_cents INTEGER NOT NULL, 
	unit_cost_cents INTEGER NOT NULL, 
	quantity INTEGER NOT NULL, 
	subtotal_cents INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(order_id) REFERENCES orders (id), 
	FOREIGN KEY(product_id) REFERENCES products (id)
);

CREATE TABLE IF NOT EXISTS payments (
	id SERIAL NOT NULL, 
	order_id INTEGER NOT NULL, 
	provider VARCHAR(40) NOT NULL, 
	external_reference VARCHAR(80) NOT NULL, 
	mp_order_id VARCHAR(120), 
	mp_payment_id VARCHAR(120), 
	idempotency_key VARCHAR(120) NOT NULL, 
	checkout_url VARCHAR(600), 
	payment_method VARCHAR(40), 
	status VARCHAR(32) NOT NULL, 
	raw_status_detail VARCHAR(120), 
	amount_cents INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(order_id) REFERENCES orders (id), 
	UNIQUE (idempotency_key)
);

CREATE TABLE IF NOT EXISTS messages (
	id SERIAL NOT NULL, 
	conversation_id INTEGER NOT NULL, 
	sender_id INTEGER NOT NULL, 
	sender_role VARCHAR(24) NOT NULL, 
	body VARCHAR(2000) NOT NULL, 
	image_url TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(conversation_id) REFERENCES conversations (id), 
	FOREIGN KEY(sender_id) REFERENCES users (id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_categories_slug ON categories (slug);

CREATE INDEX IF NOT EXISTS ix_categories_id ON categories (id);

CREATE INDEX IF NOT EXISTS ix_games_id ON games (id);

CREATE INDEX IF NOT EXISTS ix_manual_payment_settings_id ON manual_payment_settings (id);

CREATE INDEX IF NOT EXISTS ix_payment_events_id ON payment_events (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_payment_events_event_id ON payment_events (event_id);

CREATE INDEX IF NOT EXISTS ix_roles_id ON roles (id);

CREATE INDEX IF NOT EXISTS ix_store_settings_id ON store_settings (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_products_slug ON products (slug);

CREATE UNIQUE INDEX IF NOT EXISTS ix_products_sku ON products (sku);

CREATE INDEX IF NOT EXISTS ix_products_id ON products (id);

CREATE INDEX IF NOT EXISTS ix_products_status ON products (status);

CREATE INDEX IF NOT EXISTS ix_products_name ON products (name);

CREATE INDEX IF NOT EXISTS ix_users_id ON users (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email);

CREATE INDEX IF NOT EXISTS ix_addresses_id ON addresses (id);

CREATE INDEX IF NOT EXISTS ix_inventory_movements_id ON inventory_movements (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_orders_order_code ON orders (order_code);

CREATE INDEX IF NOT EXISTS ix_orders_order_status ON orders (order_status);

CREATE INDEX IF NOT EXISTS ix_orders_id ON orders (id);

CREATE INDEX IF NOT EXISTS ix_orders_payment_status ON orders (payment_status);

CREATE INDEX IF NOT EXISTS ix_product_images_id ON product_images (id);

CREATE INDEX IF NOT EXISTS ix_product_interest_requests_id ON product_interest_requests (id);

CREATE INDEX IF NOT EXISTS ix_product_variants_id ON product_variants (id);

CREATE INDEX IF NOT EXISTS ix_conversations_id ON conversations (id);

CREATE INDEX IF NOT EXISTS ix_inventory_reservations_status ON inventory_reservations (status);

CREATE INDEX IF NOT EXISTS ix_inventory_reservations_id ON inventory_reservations (id);

CREATE INDEX IF NOT EXISTS ix_manual_payments_id ON manual_payments (id);

CREATE INDEX IF NOT EXISTS ix_manual_payments_order_id ON manual_payments (order_id);

CREATE INDEX IF NOT EXISTS ix_manual_payments_status ON manual_payments (status);

CREATE INDEX IF NOT EXISTS ix_order_items_id ON order_items (id);

CREATE INDEX IF NOT EXISTS ix_payments_mp_order_id ON payments (mp_order_id);

CREATE INDEX IF NOT EXISTS ix_payments_external_reference ON payments (external_reference);

CREATE INDEX IF NOT EXISTS ix_payments_mp_payment_id ON payments (mp_payment_id);

CREATE INDEX IF NOT EXISTS ix_payments_id ON payments (id);

CREATE INDEX IF NOT EXISTS ix_messages_id ON messages (id);


-- Garantia de compatibilidade com bancos criados numa versão anterior.
ALTER TABLE products ADD COLUMN IF NOT EXISTS cost_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS unit_cost_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE manual_payments ADD COLUMN IF NOT EXISTS proof_file_data TEXT DEFAULT '';
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS about_heading VARCHAR(180) DEFAULT 'Uma loja feita por quem ama Pokémon TCG.';
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS about_intro TEXT DEFAULT '';
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS about_story TEXT DEFAULT '';
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS owner_name VARCHAR(120) DEFAULT '';
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS owner_role VARCHAR(120) DEFAULT 'Proprietário';
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS owner_bio TEXT DEFAULT '';
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS owner_photo_url TEXT DEFAULT '';
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS owner_quote VARCHAR(300) DEFAULT '';
ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS owner_highlights TEXT DEFAULT '';
ALTER TABLE products ALTER COLUMN image_url TYPE TEXT;
ALTER TABLE store_settings ALTER COLUMN owner_photo_url TYPE TEXT;

-- Limpeza EXCLUSIVA do catálogo de demonstração que vinha com versões anteriores.
-- Mantém os produtos reais que você cadastrar e mantém snapshots dos pedidos antigos.
DO $$
DECLARE demo_product_ids INTEGER[];
BEGIN
  SELECT array_agg(id) INTO demo_product_ids FROM products WHERE sku IN (
    'PKM-SV03-125', 'PKM-BST-SV08', 'PKM-BOX-ETB01', 'PKM-DCK-LIGA',
    'ACC-DBOX-PURP', 'DIG-TCGL-10', 'PKM-151-172', 'PKM-151-006',
    'PKM-DEMO-001', 'PKM-DEMO-002', 'PKM-DEMO-003', 'PKM-DEMO-004'
  );
  IF demo_product_ids IS NOT NULL THEN
    UPDATE order_items SET product_id = NULL WHERE product_id = ANY(demo_product_ids);
    UPDATE conversations SET product_id = NULL WHERE product_id = ANY(demo_product_ids);
    DELETE FROM inventory_reservations WHERE product_id = ANY(demo_product_ids);
    DELETE FROM product_interest_requests WHERE product_id = ANY(demo_product_ids);
    DELETE FROM inventory_movements WHERE product_id = ANY(demo_product_ids);
    DELETE FROM product_images WHERE product_id = ANY(demo_product_ids);
    DELETE FROM product_variants WHERE product_id = ANY(demo_product_ids);
    DELETE FROM products WHERE id = ANY(demo_product_ids);
  END IF;
END $$;

-- Tabelas acessadas exclusivamente pelo backend (políticas RLS públicas não são criadas).

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.manual_payment_settings ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.product_interest_requests ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.inventory_reservations ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.manual_payments ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;


COMMIT;
