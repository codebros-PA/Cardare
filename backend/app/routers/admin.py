import re
import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    Category,
    Conversation,
    InventoryMovement,
    InventoryReservation,
    Order,
    OrderItem,
    Product,
    ProductImage,
    ProductVariant,
    ProductInterestRequest,
    StoreSettings,
    User,
)
from app.routers.catalog import serialize_product
from app.routers.orders import serialize_order
from app.schemas import (
    AdminAccountUpdate,
    OrderStatusUpdateRequest,
    ProductCreate,
    ProductUpdate,
    StockAdjustmentRequest,
    StoreSettingsUpdate,
)
from app.security import require_admin, sanitize_text, verify_password, hash_password
from app.services.inventory_service import release_order_reservations

router = APIRouter(prefix="/api/admin", tags=["Painel Administrativo"])


def _slugify(text: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return f"{base or 'produto'}-{secrets.token_hex(3)}"


@router.get("/overview")
def admin_overview(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    orders = db.query(Order).all()
    products = db.query(Product).filter(Product.status != "archived").all()
    customers_count = db.query(User).count()
    unread_messages = sum(c.unread_by_admin for c in db.query(Conversation).all())
    open_interests = db.query(ProductInterestRequest).filter(ProductInterestRequest.status == "open").count()

    paid_revenue_cents = sum(o.total_cents for o in orders if o.payment_status == "approved")
    pending_orders = sum(
        1 for o in orders if o.order_status not in ("completed", "cancelled")
    )
    low_stock = [serialize_product(p) for p in products if p.stock_qty <= 3]

    return {
        "paid_revenue_cents": paid_revenue_cents,
        "total_orders": len(orders),
        "pending_orders": pending_orders,
        "active_products": len(products),
        "low_stock_count": len(low_stock),
        "low_stock_products": low_stock[:10],
        "customers_count": customers_count,
        "unread_messages": unread_messages,
        "open_interest_requests": open_interests,
    }


@router.get("/products")
def admin_list_products(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    items = db.query(Product).order_by(Product.id.desc()).all()
    return [serialize_product(p) for p in items]


@router.post("/products", status_code=status.HTTP_201_CREATED)
def admin_create_product(
    payload: ProductCreate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if db.query(Product).filter(Product.sku == payload.sku.strip()).first():
        raise HTTPException(status_code=409, detail="Já existe um produto com este SKU.")

    cat = db.query(Category).filter(Category.id == payload.category_id).first()
    if not cat:
        raise HTTPException(status_code=400, detail="Categoria inválida.")

    prod = Product(
        sku=sanitize_text(payload.sku, 64),
        name=sanitize_text(payload.name, 200),
        slug=_slugify(payload.name),
        description=sanitize_text(payload.description, 4000),
        category_id=payload.category_id,
        game_id=payload.game_id,
        price_cents=payload.price_cents,
        cost_cents=payload.cost_cents,
        promo_price_cents=payload.promo_price_cents,
        stock_qty=payload.stock_qty,
        status=payload.status,
        featured=payload.featured,
        tag=sanitize_text(payload.tag, 40),
        card_number=sanitize_text(payload.card_number, 40),
        set_name=sanitize_text(payload.set_name, 120),
        rarity=sanitize_text(payload.rarity, 60),
        condition=sanitize_text(payload.condition, 40),
        language=sanitize_text(payload.language, 40),
        finish=sanitize_text(payload.finish, 40),
        condition_notes=sanitize_text(payload.condition_notes, 1000),
        external_tcgdex_id=sanitize_text(payload.external_tcgdex_id, 80),
        image_url=payload.image_url.strip(),
        cover_gradient=payload.cover_gradient.strip(),
        glyph=sanitize_text(payload.glyph, 10) or "✦",
        weight_grams=payload.weight_grams,
    )
    db.add(prod)
    db.flush()

    db.add(
        InventoryMovement(
            product_id=prod.id,
            delta_qty=prod.stock_qty,
            previous_qty=0,
            new_qty=prod.stock_qty,
            reason="product_created",
            actor_user_id=admin_user.id,
            note="Cadastro inicial do produto",
        )
    )
    db.commit()
    db.refresh(prod)
    return serialize_product(prod)


@router.patch("/products/{product_id}")
def admin_update_product(
    product_id: int,
    payload: ProductUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Produto não encontrado.")

    data = payload.model_dump(exclude_unset=True)
    if "stock_qty" in data and data["stock_qty"] != prod.stock_qty:
        prev = prod.stock_qty
        new_q = data["stock_qty"]
        db.add(
            InventoryMovement(
                product_id=prod.id,
                delta_qty=new_q - prev,
                previous_qty=prev,
                new_qty=new_q,
                reason="manual_adjustment",
                actor_user_id=admin_user.id,
                note="Alteração direta na edição do produto",
            )
        )

    for key, val in data.items():
        if isinstance(val, str) and key not in ("image_url", "cover_gradient"):
            val = sanitize_text(val, 4000)
        setattr(prod, key, val)

    db.commit()
    db.refresh(prod)
    return serialize_product(prod)


@router.post("/products/{product_id}/stock")
def admin_adjust_stock(
    product_id: int,
    payload: StockAdjustmentRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Produto não encontrado.")

    prev = prod.stock_qty
    prod.stock_qty = payload.new_stock_qty
    db.add(
        InventoryMovement(
            product_id=prod.id,
            delta_qty=payload.new_stock_qty - prev,
            previous_qty=prev,
            new_qty=payload.new_stock_qty,
            reason="manual_adjustment",
            actor_user_id=admin_user.id,
            note=sanitize_text(payload.note, 255),
        )
    )
    db.commit()
    db.refresh(prod)
    return serialize_product(prod)


@router.delete("/products/{product_id}")
def admin_archive_product(
    product_id: int,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Exclusão definitiva dos dados do catálogo, preservando snapshots de pedidos antigos."""
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Produto não encontrado.")
    # Pedidos antigos mantêm nome, SKU e preço em snapshot; apenas removemos a FK.
    db.query(OrderItem).filter(OrderItem.product_id == product_id).update({OrderItem.product_id: None})
    db.query(Conversation).filter(Conversation.product_id == product_id).update({Conversation.product_id: None})
    db.query(InventoryReservation).filter(InventoryReservation.product_id == product_id).delete(synchronize_session=False)
    db.query(ProductInterestRequest).filter(ProductInterestRequest.product_id == product_id).delete(synchronize_session=False)
    db.query(InventoryMovement).filter(InventoryMovement.product_id == product_id).delete(synchronize_session=False)
    db.query(ProductImage).filter(ProductImage.product_id == product_id).delete(synchronize_session=False)
    db.query(ProductVariant).filter(ProductVariant.product_id == product_id).delete(synchronize_session=False)
    db.delete(prod)
    db.commit()
    return {"message": "Produto excluído definitivamente. Dados de pedidos antigos foram preservados."}


@router.get("/products/{product_id}/movements")
def admin_product_movements(
    product_id: int,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    movs = (
        db.query(InventoryMovement)
        .filter(InventoryMovement.product_id == product_id)
        .order_by(InventoryMovement.created_at.desc(), InventoryMovement.id.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": m.id,
            "delta_qty": m.delta_qty,
            "previous_qty": m.previous_qty,
            "new_qty": m.new_qty,
            "reason": m.reason,
            "reference_id": m.reference_id,
            "actor_name": m.actor.name if m.actor else "Sistema",
            "note": m.note,
            "created_at": m.created_at.isoformat(),
        }
        for m in movs
    ]


@router.get("/orders")
def admin_list_orders(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    orders = db.query(Order).order_by(Order.created_at.desc(), Order.id.desc()).all()
    return [serialize_order(o) for o in orders]


@router.patch("/orders/{order_code}")
def admin_update_order(
    order_code: str,
    payload: OrderStatusUpdateRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """
    Atualiza apenas status operacional/logístico do pedido.
    Nunca permite aprovar pagamento manualmente sem confirmação do provedor (Seção 6.4).
    """
    order = db.query(Order).filter(Order.order_code == order_code).first()
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado.")

    if payload.order_status in ("confirmed", "preparing", "ready_for_pickup", "shipped", "completed"):
        if order.payment_status != "approved":
            raise HTTPException(
                status_code=400,
                detail="O pagamento ainda não foi aprovado pelo provedor. Não é permitido avançar a logística.",
            )

    if payload.order_status == "cancelled" and order.order_status != "cancelled":
        release_order_reservations(db, order.id, reason="admin_cancelled_order")
        if order.payment_status == "pending":
            order.payment_status = "cancelled"

    order.order_status = payload.order_status
    if payload.tracking_code is not None:
        order.tracking_code = sanitize_text(payload.tracking_code, 80)
    if payload.admin_note is not None:
        order.admin_note = sanitize_text(payload.admin_note, 500)

    db.commit()
    db.refresh(order)
    return serialize_order(order)


@router.get("/customers")
def admin_list_customers(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    result = []
    for u in users:
        paid_orders = [o for o in u.orders if o.payment_status == "approved"]
        result.append(
            {
                "id": u.id,
                "name": u.name,
                "email": u.email,
                "phone": u.phone or "",
                "role": u.role.name if u.role else "customer",
                "orders_count": len(u.orders),
                "total_spent_cents": sum(o.total_cents for o in paid_orders),
                "created_at": u.created_at.isoformat(),
            }
        )
    return result


@router.get("/interest-requests")
def admin_list_interest_requests(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    reqs = (
        db.query(ProductInterestRequest)
        .order_by(ProductInterestRequest.created_at.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "product_id": r.product_id,
            "product_name": r.product.name if r.product else "Produto",
            "product_sku": r.product.sku if r.product else "",
            "customer_name": r.user.name if r.user else "",
            "customer_email": r.user.email if r.user else "",
            "status": r.status,
            "note": r.note,
            "created_at": r.created_at.isoformat(),
        }
        for r in reqs
    ]


@router.patch("/interest-requests/{req_id}")
def admin_resolve_interest(
    req_id: int,
    status_value: str = "resolved",
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    req = db.query(ProductInterestRequest).filter(ProductInterestRequest.id == req_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada.")
    req.status = status_value
    db.commit()
    return {"message": "Solicitação atualizada."}


@router.patch("/store-settings")
def admin_update_store_settings(
    payload: StoreSettingsUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    st = db.query(StoreSettings).first()
    if not st:
        st = StoreSettings()
        db.add(st)
        db.flush()

    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(st, k, v)
    db.commit()
    db.refresh(st)
    return {"message": "Configurações da loja atualizadas com sucesso."}

@router.post("/account")
def admin_update_account(
    payload: AdminAccountUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Permite ao administrador alterar o próprio e-mail e senha após confirmar a senha atual."""
    if not verify_password(payload.current_password, admin_user.password_hash):
        raise HTTPException(status_code=400, detail="Senha atual incorreta.")
    new_email = payload.email.strip().lower()
    if "@" not in new_email or "." not in new_email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Informe um e-mail válido.")
    existing = db.query(User).filter(User.email == new_email, User.id != admin_user.id).first()
    if existing:
        raise HTTPException(status_code=409, detail="Este e-mail já está em uso.")
    admin_user.email = new_email
    if payload.new_password:
        admin_user.password_hash = hash_password(payload.new_password)
    db.commit()
    db.refresh(admin_user)
    return {
        "id": admin_user.id,
        "name": admin_user.name,
        "email": admin_user.email,
        "phone": admin_user.phone or "",
        "role": admin_user.role.name if admin_user.role else "admin",
        "created_at": admin_user.created_at.isoformat(),
    }

