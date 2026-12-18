from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime, ForeignKey, UniqueConstraint
)
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Role(Base):
    __tablename__ = "roles"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(40), unique=True, nullable=False)  # 'customer' | 'admin'
    description = Column(String(255), default="")


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=False)
    phone = Column(String(40), default="")
    password_hash = Column(String(255), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    reset_token = Column(String(120), nullable=True)
    reset_token_expires = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    role = relationship("Role")
    addresses = relationship("Address", back_populates="user", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="user")


class Address(Base):
    __tablename__ = "addresses"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    label = Column(String(60), default="Principal")
    recipient_name = Column(String(120), nullable=False)
    zip_code = Column(String(20), nullable=False)
    street = Column(String(180), nullable=False)
    number = Column(String(30), nullable=False)
    complement = Column(String(120), default="")
    neighborhood = Column(String(120), nullable=False)
    city = Column(String(120), nullable=False)
    state = Column(String(10), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    user = relationship("User", back_populates="addresses")


class Category(Base):
    __tablename__ = "categories"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(80), unique=True, nullable=False)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    icon = Column(String(20), default="🃏")
    subtitle = Column(String(120), default="")
    sort_order = Column(Integer, default=0)


class Game(Base):
    __tablename__ = "games"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(80), unique=True, nullable=False)
    slug = Column(String(80), unique=True, nullable=False)
    active = Column(Boolean, default=True)


class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String(64), unique=True, index=True, nullable=False)
    name = Column(String(200), index=True, nullable=False)
    slug = Column(String(220), unique=True, index=True, nullable=False)
    description = Column(Text, default="")
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    game_id = Column(Integer, ForeignKey("games.id"), nullable=False)

    # Preço armazenado em centavos inteiros (evita erro de ponto flutuante)
    price_cents = Column(Integer, nullable=False)
    cost_cents = Column(Integer, default=0, nullable=False)
    promo_price_cents = Column(Integer, nullable=True)
    stock_qty = Column(Integer, default=0, nullable=False)

    # Status: draft | published | paused | archived
    status = Column(String(24), default="published", index=True, nullable=False)
    featured = Column(Boolean, default=False, nullable=False)
    tag = Column(String(40), default="")

    # Campos específicos de TCG / Carta Avulsa
    card_number = Column(String(40), default="")
    set_name = Column(String(120), default="")
    rarity = Column(String(60), default="")
    condition = Column(String(40), default="Near Mint")  # NM, LP, MP, HP, Danificada, Lacrado, Novo, Digital
    language = Column(String(40), default="Português")
    finish = Column(String(40), default="Normal")  # Normal, Holo, Reverse Holo, Full Art, Promo
    condition_notes = Column(Text, default="")
    external_tcgdex_id = Column(String(80), default="")

    # Visual ilustrativo / foto própria
    image_url = Column(Text, default="")
    cover_gradient = Column(String(160), default="linear-gradient(145deg,#4932a5,#a993ed)")
    glyph = Column(String(10), default="✦")
    weight_grams = Column(Integer, default=50)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    category = relationship("Category")
    game = relationship("Game")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")
    images = relationship("ProductImage", back_populates="product", cascade="all, delete-orphan")


class ProductVariant(Base):
    __tablename__ = "product_variants"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    sku = Column(String(64), unique=True, nullable=False)
    condition = Column(String(40), default="Near Mint")
    language = Column(String(40), default="Português")
    finish = Column(String(40), default="Normal")
    price_cents = Column(Integer, nullable=False)
    stock_qty = Column(Integer, default=0, nullable=False)

    product = relationship("Product", back_populates="variants")


class ProductImage(Base):
    __tablename__ = "product_images"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    url = Column(String(500), nullable=False)
    alt_text = Column(String(200), default="")
    is_primary = Column(Boolean, default=False)

    product = relationship("Product", back_populates="images")


class InventoryMovement(Base):
    __tablename__ = "inventory_movements"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    delta_qty = Column(Integer, nullable=False)  # positivo = entrada, negativo = saída/reserva
    previous_qty = Column(Integer, nullable=False)
    new_qty = Column(Integer, nullable=False)
    reason = Column(String(80), nullable=False)  # manual_adjustment | order_reserved | order_released | initial_seed
    reference_id = Column(String(80), default="")
    actor_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    note = Column(String(255), default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    product = relationship("Product")
    actor = relationship("User")


class Order(Base):
    __tablename__ = "orders"
    id = Column(Integer, primary_key=True, index=True)
    order_code = Column(String(32), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Estados estritamente separados (Seção 8.4)
    # payment_status: pending | in_process | approved | rejected | cancelled | refunded
    payment_status = Column(String(32), default="pending", index=True, nullable=False)
    # order_status: awaiting_payment | confirmed | preparing | ready_for_pickup | shipped | completed | cancelled
    order_status = Column(String(32), default="awaiting_payment", index=True, nullable=False)

    subtotal_cents = Column(Integer, nullable=False)
    shipping_cents = Column(Integer, default=0, nullable=False)
    total_cents = Column(Integer, nullable=False)

    fulfillment_type = Column(String(32), default="pickup", nullable=False)  # pickup | local_delivery | national_shipping
    shipping_address_snapshot = Column(Text, default="{}")
    tracking_code = Column(String(80), default="")
    customer_note = Column(Text, default="")
    admin_note = Column(Text, default="")

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)

    # Snapshot histórico imutável no momento da compra (Seção 8.3)
    product_name_snapshot = Column(String(200), nullable=False)
    sku_snapshot = Column(String(64), nullable=False)
    category_snapshot = Column(String(80), default="")
    condition_snapshot = Column(String(40), default="")
    language_snapshot = Column(String(40), default="")
    finish_snapshot = Column(String(40), default="")
    unit_price_cents = Column(Integer, nullable=False)
    unit_cost_cents = Column(Integer, default=0, nullable=False)
    quantity = Column(Integer, nullable=False)
    subtotal_cents = Column(Integer, nullable=False)

    order = relationship("Order", back_populates="items")


class InventoryReservation(Base):
    __tablename__ = "inventory_reservations"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Integer, nullable=False)
    # status: active | confirmed | released | expired
    status = Column(String(24), default="active", index=True, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Payment(Base):
    """Tabela legada mantida para compatibilidade com pedidos antigos.

    O fluxo atual usa ManualPayment e não cria cobranças por gateway.
    """
    __tablename__ = "payments"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    provider = Column(String(40), default="manual_legacy", nullable=False)
    external_reference = Column(String(80), index=True, nullable=False)
    mp_order_id = Column(String(120), index=True, default="")
    mp_payment_id = Column(String(120), index=True, default="")
    idempotency_key = Column(String(120), unique=True, nullable=False)
    checkout_url = Column(String(600), default="")
    payment_method = Column(String(40), default="manual_legacy")
    status = Column(String(32), default="pending", nullable=False)
    raw_status_detail = Column(String(120), default="")
    amount_cents = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    order = relationship("Order", back_populates="payments")


class PaymentEvent(Base):
    __tablename__ = "payment_events"
    id = Column(Integer, primary_key=True, index=True)
    provider = Column(String(40), default="manual_legacy", nullable=False)
    event_id = Column(String(160), unique=True, index=True, nullable=False)  # Deduplicação idempotente
    event_type = Column(String(80), nullable=False)
    resource_id = Column(String(120), default="")
    payload_json = Column(Text, default="{}")
    processed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class ManualPaymentSettings(Base):
    """Instruções de pagamento mantidas pela loja; não guarda credenciais de gateway."""
    __tablename__ = "manual_payment_settings"
    id = Column(Integer, primary_key=True, index=True)
    pix_key = Column(String(180), default="")
    pix_key_type = Column(String(40), default="Chave aleatória")
    beneficiary_name = Column(String(160), default="")
    bank_name = Column(String(120), default="")
    pix_instructions = Column(Text, default="Confira o nome do recebedor antes de confirmar o Pix.")
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class ManualPayment(Base):
    """Registro auditável de intenção, comprovante e conferência manual de pagamento."""
    __tablename__ = "manual_payments"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    method = Column(String(32), nullable=False)  # pix | card_link | transfer | cash
    kind = Column(String(32), default="intent", nullable=False)  # intent | proof | payment_link
    status = Column(String(32), default="awaiting_payment", index=True, nullable=False)
    amount_cents = Column(Integer, nullable=False)
    external_url = Column(String(600), default="")
    proof_reference = Column(String(180), default="")
    customer_note = Column(String(1000), default="")
    proof_file_data = Column(Text, default="")
    admin_note = Column(String(1000), default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    order = relationship("Order")
    customer = relationship("User", foreign_keys=[customer_id])
    created_by = relationship("User", foreign_keys=[created_by_id])
    reviewed_by = relationship("User", foreign_keys=[reviewed_by_id])


class Conversation(Base):
    __tablename__ = "conversations"
    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    subject = Column(String(160), default="Atendimento geral")
    unread_by_admin = Column(Integer, default=0, nullable=False)
    unread_by_customer = Column(Integer, default=0, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    customer = relationship("User")
    order = relationship("Order")
    product = relationship("Product")
    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    sender_role = Column(String(24), nullable=False)  # customer | admin
    body = Column(String(2000), nullable=False)
    image_url = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    conversation = relationship("Conversation", back_populates="messages")
    sender = relationship("User")


class ProductInterestRequest(Base):
    __tablename__ = "product_interest_requests"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(String(24), default="open", nullable=False)  # open | contacted | resolved
    note = Column(String(255), default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    product = relationship("Product")
    user = relationship("User")

    __table_args__ = (
        UniqueConstraint("product_id", "user_id", name="uq_interest_product_user"),
    )


class StoreSettings(Base):
    __tablename__ = "store_settings"
    id = Column(Integer, primary_key=True, index=True)
    store_name = Column(String(120), default="Cardare TCG Shop")
    tagline = Column(String(180), default="Jogos e Colecionáveis")
    legal_name = Column(String(180), default="[RAZÃO SOCIAL — PREENCHER COM PROPRIETÁRIO]")
    cnpj = Column(String(40), default="[CNPJ — PREENCHER COM PROPRIETÁRIO]")
    address_line = Column(String(255), default="Rua 61, Quadra 83, Lote 27B, Sala 5 (Sobreloja Jardim Céu Azul, 2ª Etapa), Valparaíso de Goiás - GO, 72871-061")
    access_instructions = Column(Text, default="[CONFIRMAR ANDAR, REFERÊNCIA E INSTRUÇÕES DE ACESSO COM PROPRIETÁRIO]")
    opening_hours = Column(String(255), default="[HORÁRIO DE FUNCIONAMENTO — CONFIRMAR COM PROPRIETÁRIO]")
    whatsapp_number = Column(String(40), default="556198911356")
    whatsapp_display = Column(String(40), default="+55 (61) 9891-1356")
    instagram_handle = Column(String(80), default="@cardaretcg")
    contact_email = Column(String(140), default="contato@cardaretcg.com")
    maps_url = Column(String(500), default="https://www.google.com/maps/search/?api=1&query=Rua+61+Quadra+83+Lote+27B+Sala+5+Jardim+Ceu+Azul+Valparaiso+de+Goias+GO+72871-061")
    pickup_enabled = Column(Boolean, default=True)
    pickup_instructions = Column(Text, default="Retirada gratuita na loja mediante agendamento após aprovação do pagamento.")
    local_delivery_enabled = Column(Boolean, default=True)
    local_delivery_fee_cents = Column(Integer, default=1500)  # R$ 15,00 provisório editável
    national_shipping_enabled = Column(Boolean, default=True)
    national_shipping_fee_cents = Column(Integer, default=2990)  # R$ 29,90 provisório editável
    # Conteúdo institucional da página "Sobre nós", editável pelo painel.
    about_heading = Column(String(180), default="Uma loja feita por quem ama Pokémon TCG.")
    about_intro = Column(Text, default="A Cardare TCG Shop nasceu para aproximar jogadores, colecionadores e apaixonados pelo universo Pokémon TCG.")
    about_story = Column(Text, default="Estamos em Valparaíso de Goiás, Goiás, e queremos construir um espaço de confiança para encontrar cartas, descobrir novidades, fortalecer coleções e compartilhar a paixão pelo jogo.")
    owner_name = Column(String(120), default="")
    owner_role = Column(String(120), default="Proprietário")
    owner_bio = Column(Text, default="Apresente aqui a história do proprietário e a inspiração para criar a Cardare.")
    owner_photo_url = Column(Text, default="")
    owner_quote = Column(String(300), default="Cada coleção tem uma história. Queremos fazer parte da sua.")
    owner_highlights = Column(Text, default="Atendimento próximo\nCuradoria de cartas e colecionáveis\nComunidade Pokémon TCG")
