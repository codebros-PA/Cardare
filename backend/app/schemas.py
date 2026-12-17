from datetime import datetime
from typing import List, Optional, Literal
import re
from pydantic import BaseModel, Field, field_validator


# --- Auth ---
class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=180)
    password: str = Field(..., min_length=6, max_length=128)
    phone: str = Field(default="", max_length=40)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("E-mail inválido.")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        digits = re.sub(r"\D", "", v or "")
        if (len(digits) in (12, 13)) and digits.startswith("55"):
            digits = digits[2:]
        if not digits:
            return ""
        if len(digits) not in (10, 11):
            raise ValueError("Telefone inválido. Informe DDD + número com 10 ou 11 dígitos.")
        return digits


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=180)
    password: str = Field(..., min_length=1, max_length=128)


class ProfileUpdateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(default="", max_length=40)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        digits = re.sub(r"\D", "", v or "")
        if (len(digits) in (12, 13)) and digits.startswith("55"):
            digits = digits[2:]
        if not digits:
            return ""
        if len(digits) not in (10, 11):
            raise ValueError("Telefone inválido. Informe DDD + número com 10 ou 11 dígitos.")
        return digits


class AdminAccountUpdate(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    email: str = Field(..., min_length=5, max_length=180)
    new_password: Optional[str] = Field(default=None, min_length=8, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=180)


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=6, max_length=120)
    new_password: str = Field(..., min_length=6, max_length=128)


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    phone: str
    role: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Catalog / Products ---
class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    icon: str
    subtitle: str
    sort_order: int


class GameOut(BaseModel):
    id: int
    name: str
    slug: str


class ProductCreate(BaseModel):
    sku: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=200)
    description: str = Field(default="", max_length=4000)
    category_id: int
    game_id: int = 1
    price_cents: int = Field(..., ge=50)
    cost_cents: int = Field(default=0, ge=0)
    promo_price_cents: Optional[int] = Field(default=None, ge=50)
    stock_qty: int = Field(..., ge=0)
    status: Literal["draft", "published", "paused", "archived"] = "published"
    featured: bool = False
    tag: str = Field(default="", max_length=40)
    card_number: str = Field(default="", max_length=40)
    set_name: str = Field(default="", max_length=120)
    rarity: str = Field(default="", max_length=60)
    condition: str = Field(default="Near Mint", max_length=40)
    language: str = Field(default="Português", max_length=40)
    finish: str = Field(default="Normal", max_length=40)
    condition_notes: str = Field(default="", max_length=1000)
    external_tcgdex_id: str = Field(default="", max_length=80)
    image_url: str = Field(default="", max_length=1_500_000)
    cover_gradient: str = Field(default="linear-gradient(145deg,#4932a5,#a993ed)", max_length=160)
    glyph: str = Field(default="✦", max_length=10)
    weight_grams: int = Field(default=50, ge=1)


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    description: Optional[str] = Field(default=None, max_length=4000)
    category_id: Optional[int] = None
    game_id: Optional[int] = None
    price_cents: Optional[int] = Field(default=None, ge=50)
    cost_cents: Optional[int] = Field(default=None, ge=0)
    promo_price_cents: Optional[int] = None
    stock_qty: Optional[int] = Field(default=None, ge=0)
    status: Optional[Literal["draft", "published", "paused", "archived"]] = None
    featured: Optional[bool] = None
    tag: Optional[str] = Field(default=None, max_length=40)
    card_number: Optional[str] = Field(default=None, max_length=40)
    set_name: Optional[str] = Field(default=None, max_length=120)
    rarity: Optional[str] = Field(default=None, max_length=60)
    condition: Optional[str] = Field(default=None, max_length=40)
    language: Optional[str] = Field(default=None, max_length=40)
    finish: Optional[str] = Field(default=None, max_length=40)
    condition_notes: Optional[str] = Field(default=None, max_length=1000)
    external_tcgdex_id: Optional[str] = Field(default=None, max_length=80)
    image_url: Optional[str] = Field(default=None, max_length=500)
    cover_gradient: Optional[str] = Field(default=None, max_length=160)
    glyph: Optional[str] = Field(default=None, max_length=10)


class StockAdjustmentRequest(BaseModel):
    new_stock_qty: int = Field(..., ge=0)
    note: str = Field(default="Ajuste manual pelo painel", max_length=255)


class ProductOut(BaseModel):
    id: int
    sku: str
    name: str
    slug: str
    description: str
    category_id: int
    category_name: str
    category_slug: str
    game_id: int
    game_name: str
    price_cents: int
    cost_cents: int = 0
    promo_price_cents: Optional[int]
    effective_price_cents: int
    stock_qty: int
    status: str
    featured: bool
    tag: str
    card_number: str
    set_name: str
    rarity: str
    condition: str
    language: str
    finish: str
    condition_notes: str
    image_url: str
    external_tcgdex_id: str = ""
    cover_gradient: str
    glyph: str


# --- Orders & Checkout ---
class CartItemIn(BaseModel):
    product_id: int
    quantity: int = Field(..., ge=1, le=99)


class ShippingAddressIn(BaseModel):
    recipient_name: str = Field(default="", max_length=120)
    zip_code: str = Field(default="", max_length=20)
    street: str = Field(default="", max_length=180)
    number: str = Field(default="", max_length=30)
    complement: str = Field(default="", max_length=120)
    neighborhood: str = Field(default="", max_length=120)
    city: str = Field(default="", max_length=120)
    state: str = Field(default="", max_length=10)


class CreateOrderRequest(BaseModel):
    items: List[CartItemIn] = Field(..., min_length=1)
    fulfillment_type: Literal["pickup", "local_delivery", "national_shipping"] = "pickup"
    shipping_address: Optional[ShippingAddressIn] = None
    customer_note: str = Field(default="", max_length=500)
    shipping_service_id: Optional[int] = None


class OrderStatusUpdateRequest(BaseModel):
    order_status: Literal[
        "awaiting_payment",
        "confirmed",
        "preparing",
        "ready_for_pickup",
        "shipped",
        "completed",
        "cancelled",
    ]
    tracking_code: Optional[str] = Field(default=None, max_length=80)
    admin_note: Optional[str] = Field(default=None, max_length=500)


# --- Chat ---
class StartConversationRequest(BaseModel):
    subject: str = Field(default="Dúvida sobre a loja", max_length=160)
    product_id: Optional[int] = None
    order_id: Optional[int] = None
    message: str = Field(..., min_length=1, max_length=1500)


class SendMessageRequest(BaseModel):
    body: str = Field(..., min_length=1, max_length=1500)


# --- Store Settings ---
class StoreSettingsUpdate(BaseModel):
    store_name: Optional[str] = Field(default=None, max_length=120)
    tagline: Optional[str] = Field(default=None, max_length=180)
    legal_name: Optional[str] = Field(default=None, max_length=180)
    cnpj: Optional[str] = Field(default=None, max_length=40)
    address_line: Optional[str] = Field(default=None, max_length=255)
    access_instructions: Optional[str] = Field(default=None, max_length=1000)
    opening_hours: Optional[str] = Field(default=None, max_length=255)
    whatsapp_number: Optional[str] = Field(default=None, max_length=40)
    whatsapp_display: Optional[str] = Field(default=None, max_length=40)
    instagram_handle: Optional[str] = Field(default=None, max_length=80)
    contact_email: Optional[str] = Field(default=None, max_length=140)
    maps_url: Optional[str] = Field(default=None, max_length=500)
    pickup_enabled: Optional[bool] = None
    pickup_instructions: Optional[str] = Field(default=None, max_length=1000)
    local_delivery_enabled: Optional[bool] = None
    local_delivery_fee_cents: Optional[int] = Field(default=None, ge=0)
    national_shipping_enabled: Optional[bool] = None
    national_shipping_fee_cents: Optional[int] = Field(default=None, ge=0)
    about_heading: Optional[str] = Field(default=None, max_length=180)
    about_intro: Optional[str] = Field(default=None, max_length=1200)
    about_story: Optional[str] = Field(default=None, max_length=4000)
    owner_name: Optional[str] = Field(default=None, max_length=120)
    owner_role: Optional[str] = Field(default=None, max_length=120)
    owner_bio: Optional[str] = Field(default=None, max_length=2000)
    owner_photo_url: Optional[str] = Field(default=None, max_length=1_500_000)
    owner_quote: Optional[str] = Field(default=None, max_length=300)
    owner_highlights: Optional[str] = Field(default=None, max_length=1200)
