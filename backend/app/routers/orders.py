import json
import secrets
import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Order, OrderItem, Product, StoreSettings, User
from app.schemas import CreateOrderRequest
from app.security import get_current_user, sanitize_text
from app.services.inventory_service import release_expired_reservations, reserve_stock_atomic

router = APIRouter(prefix="/api/orders", tags=["Pedidos"])


def serialize_order(o: Order) -> dict:
    try:
        addr = json.loads(o.shipping_address_snapshot or "{}")
    except Exception:
        addr = {}
    return {
        "id": o.id,
        "order_code": o.order_code,
        "customer_name": o.user.name if o.user else "",
        "customer_email": o.user.email if o.user else "",
        "payment_status": o.payment_status,
        "order_status": o.order_status,
        "subtotal_cents": o.subtotal_cents,
        "shipping_cents": o.shipping_cents,
        "total_cents": o.total_cents,
        "fulfillment_type": o.fulfillment_type,
        "shipping_address": addr,
        "tracking_code": o.tracking_code or "",
        "customer_note": o.customer_note or "",
        "created_at": o.created_at.isoformat(),
        "items": [
            {
                "id": i.id,
                "product_id": i.product_id,
                "product_name": i.product_name_snapshot,
                "sku": i.sku_snapshot,
                "category": i.category_snapshot,
                "condition": i.condition_snapshot,
                "language": i.language_snapshot,
                "finish": i.finish_snapshot,
                "unit_price_cents": i.unit_price_cents,
                "unit_cost_cents": i.unit_cost_cents or 0,
                "quantity": i.quantity,
                "subtotal_cents": i.subtotal_cents,
            }
            for i in o.items
        ],
        "payments": [
            {
                "id": p.id,
                "provider": p.provider,
                "status": p.status,
                "payment_method": p.payment_method,
                "checkout_url": p.checkout_url,
                "amount_cents": p.amount_cents,
            }
            for p in o.payments
        ],
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_order(
    payload: CreateOrderRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Cria pedido no servidor (Seção 8.1):
    1. Libera reservas expiradas antes de checar disponibilidade.
    2. Recalcula preços e frete exclusivamente no servidor.
    3. Grava snapshot histórico imutável dos itens.
    4. Reserva estoque atomicamente (impede overselling concorrente).
    """
    release_expired_reservations(db)

    store = db.query(StoreSettings).first()
    if payload.fulfillment_type == "pickup":
        if store and not store.pickup_enabled:
            raise HTTPException(status_code=400, detail="Retirada na loja desabilitada no momento.")
        shipping_cents = 0
    elif payload.fulfillment_type == "local_delivery":
        if store and not store.local_delivery_enabled:
            raise HTTPException(status_code=400, detail="Entrega local desabilitada no momento.")
        if not payload.shipping_address or not payload.shipping_address.street.strip():
            raise HTTPException(status_code=400, detail="Informe o endereço para entrega local.")
        shipping_cents = store.local_delivery_fee_cents if store else 1500
    else:
        if store and not store.national_shipping_enabled:
            raise HTTPException(status_code=400, detail="Envio nacional desabilitado no momento.")
        if not payload.shipping_address or not payload.shipping_address.zip_code.strip():
            raise HTTPException(status_code=400, detail="Informe o endereço e CEP para envio.")
        shipping_cents = store.national_shipping_fee_cents if store else 2990
        if payload.shipping_service_id is not None:
            token = settings.MELHOR_ENVIO_TOKEN.strip()
            if not token:
                raise HTTPException(status_code=503, detail="A cotação selecionada não pode ser validada: Melhor Envio não está configurado.")
            cep_to = "".join(ch for ch in payload.shipping_address.zip_code if ch.isdigit())
            base = "https://sandbox.melhorenvio.com.br" if settings.MELHOR_ENVIO_MODE.lower() == "sandbox" else "https://melhorenvio.com.br"
            quote_body = {"from": {"postal_code": settings.SHIPPING_ORIGIN_ZIP}, "to": {"postal_code": cep_to}, "products": [{"id": "cardare-order", "width": 20, "height": 4, "length": 15, "weight": 0.35, "insurance_value": 100, "quantity": sum(max(1, int(i.quantity)) for i in payload.items)}], "options": {"receipt": False, "own_hand": False}}
            try:
                async with httpx.AsyncClient(timeout=18.0) as client:
                    quote_response = await client.post(f"{base}/api/v2/me/shipment/calculate", json=quote_body, headers={"Authorization": f"Bearer {token}", "Accept": "application/json", "Content-Type": "application/json", "User-Agent": "CardareTCGShop/2.2"})
                quote_response.raise_for_status()
                available = quote_response.json()
                selected = next((q for q in available if isinstance(q, dict) and str(q.get("id")) == str(payload.shipping_service_id) and q.get("price") is not None and not q.get("error")), None)
                if not selected:
                    raise HTTPException(status_code=409, detail="A opção de frete selecionada não está mais disponível. Calcule novamente.")
                shipping_cents = int(round(float(str(selected["price"]).replace(",", ".")) * 100))
            except HTTPException:
                raise
            except (httpx.HTTPError, ValueError, TypeError) as exc:
                raise HTTPException(status_code=502, detail="Não foi possível validar novamente o frete escolhido.") from exc

    # Agrega quantidades caso o mesmo product_id venha repetido
    merged_qty = {}
    for item in payload.items:
        merged_qty[item.product_id] = merged_qty.get(item.product_id, 0) + item.quantity

    subtotal_cents = 0
    prepared_items = []
    for pid, qty in merged_qty.items():
        product = db.query(Product).filter(Product.id == pid, Product.status == "published").first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Produto #{pid} indisponível.")
        if product.stock_qty < qty:
            raise HTTPException(
                status_code=409,
                detail=f"Estoque insuficiente para '{product.name}' (disponível: {product.stock_qty}).",
            )
        unit_price = (
            product.promo_price_cents
            if (product.promo_price_cents and product.promo_price_cents < product.price_cents)
            else product.price_cents
        )
        line_sub = unit_price * qty
        subtotal_cents += line_sub
        prepared_items.append((product, qty, unit_price, line_sub))

    total_cents = subtotal_cents + shipping_cents
    order_code = f"CD-{secrets.randbelow(900000) + 100000}"

    addr_snapshot = (
        payload.shipping_address.model_dump() if payload.shipping_address else {"mode": "Retirada na loja"}
    )

    try:
        order = Order(
            order_code=order_code,
            user_id=current_user.id,
            payment_status="pending",
            order_status="awaiting_payment",
            subtotal_cents=subtotal_cents,
            shipping_cents=shipping_cents,
            total_cents=total_cents,
            fulfillment_type=payload.fulfillment_type,
            shipping_address_snapshot=json.dumps(addr_snapshot, ensure_ascii=False),
            customer_note=sanitize_text(payload.customer_note, 500),
        )
        db.add(order)
        db.flush()

        for product, qty, unit_price, line_sub in prepared_items:
            reserve_stock_atomic(
                db=db,
                order_id=order.id,
                product_id=product.id,
                quantity=qty,
                actor_user_id=current_user.id,
            )
            db.add(
                OrderItem(
                    order_id=order.id,
                    product_id=product.id,
                    product_name_snapshot=product.name,
                    sku_snapshot=product.sku,
                    category_snapshot=product.category.name if product.category else "",
                    condition_snapshot=product.condition or "",
                    language_snapshot=product.language or "",
                    finish_snapshot=product.finish or "",
                    unit_price_cents=unit_price,
                    unit_cost_cents=product.cost_cents or 0,
                    quantity=qty,
                    subtotal_cents=line_sub,
                )
            )

        db.commit()
        db.refresh(order)
        return serialize_order(order)
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Erro ao criar pedido: {str(exc)}")


@router.get("/my")
def list_my_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    release_expired_reservations(db)
    orders = (
        db.query(Order)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc(), Order.id.desc())
        .all()
    )
    return [serialize_order(o) for o in orders]


@router.get("/{order_code}")
def get_order_detail(
    order_code: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.order_code == order_code).first()
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado.")
    is_admin = current_user.role and current_user.role.name == "admin"
    if not is_admin and order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Você não tem permissão para visualizar este pedido.")
    return serialize_order(order)
