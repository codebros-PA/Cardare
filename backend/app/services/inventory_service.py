from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.config import settings
from app.models import Product, InventoryMovement, InventoryReservation, Order


def release_expired_reservations(db: Session) -> int:
    """Libera automaticamente reservas expiradas (ex.: cliente abandonou checkout há >30min)."""
    now = datetime.now(timezone.utc)
    expired = (
        db.query(InventoryReservation)
        .filter(
            InventoryReservation.status == "active",
            InventoryReservation.expires_at <= now,
        )
        .all()
    )
    if not expired:
        return 0

    count = 0
    for res in expired:
        product = db.query(Product).filter(Product.id == res.product_id).first()
        if product:
            prev = product.stock_qty
            product.stock_qty = prev + res.quantity
            db.add(
                InventoryMovement(
                    product_id=product.id,
                    delta_qty=res.quantity,
                    previous_qty=prev,
                    new_qty=product.stock_qty,
                    reason="reservation_expired",
                    reference_id=f"order:{res.order_id}",
                    note="Reserva expirada automaticamente; estoque devolvido.",
                )
            )
        res.status = "expired"
        order = db.query(Order).filter(Order.id == res.order_id).first()
        if order and order.payment_status == "pending":
            order.payment_status = "cancelled"
            order.order_status = "cancelled"
        count += 1

    db.commit()
    return count


def reserve_stock_atomic(
    db: Session,
    order_id: int,
    product_id: int,
    quantity: int,
    actor_user_id: Optional[int] = None,
) -> InventoryReservation:
    """
    Reserva estoque de forma atômica via UPDATE condicional (stock_qty >= quantity).
    Impede que dois clientes comprem a mesma unidade simultaneamente (Seção 8.2).
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product or product.status != "published":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Produto #{product_id} não está disponível para compra.",
        )

    prev_qty = product.stock_qty
    # UPDATE atômico no banco: só decrementa se stock_qty >= quantity
    updated_rows = (
        db.query(Product)
        .filter(
            Product.id == product_id,
            Product.status == "published",
            Product.stock_qty >= quantity,
        )
        .update(
            {Product.stock_qty: Product.stock_qty - quantity},
            synchronize_session="fetch",
        )
    )
    if updated_rows == 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Estoque insuficiente para '{product.name}'. Outra pessoa pode ter acabado de reservar.",
        )

    db.refresh(product)
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=settings.RESERVATION_TTL_MINUTES)
    reservation = InventoryReservation(
        order_id=order_id,
        product_id=product.id,
        quantity=quantity,
        status="active",
        expires_at=expires_at,
    )
    db.add(reservation)
    db.add(
        InventoryMovement(
            product_id=product.id,
            delta_qty=-quantity,
            previous_qty=prev_qty,
            new_qty=product.stock_qty,
            reason="order_reserved",
            reference_id=f"order:{order_id}",
            actor_user_id=actor_user_id,
            note=f"Reserva temporária de {settings.RESERVATION_TTL_MINUTES} min para checkout.",
        )
    )
    return reservation


def confirm_order_reservations(db: Session, order_id: int) -> None:
    reservations = (
        db.query(InventoryReservation)
        .filter(
            InventoryReservation.order_id == order_id,
            InventoryReservation.status == "active",
        )
        .all()
    )
    for res in reservations:
        res.status = "confirmed"


def release_order_reservations(db: Session, order_id: int, reason: str = "payment_cancelled") -> None:
    reservations = (
        db.query(InventoryReservation)
        .filter(
            InventoryReservation.order_id == order_id,
            InventoryReservation.status == "active",
        )
        .all()
    )
    for res in reservations:
        product = db.query(Product).filter(Product.id == res.product_id).first()
        if product:
            prev = product.stock_qty
            product.stock_qty = prev + res.quantity
            db.add(
                InventoryMovement(
                    product_id=product.id,
                    delta_qty=res.quantity,
                    previous_qty=prev,
                    new_qty=product.stock_qty,
                    reason=reason,
                    reference_id=f"order:{order_id}",
                    note="Estoque liberado por cancelamento/recusa de pagamento.",
                )
            )
        res.status = "released"
