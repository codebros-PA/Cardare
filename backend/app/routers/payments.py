from datetime import datetime, timezone
from typing import Literal, Optional
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import (
    Conversation, ManualPayment, ManualPaymentSettings, Message, Order, User
)
from app.security import get_current_user, require_admin, sanitize_text
from app.services.inventory_service import confirm_order_reservations

router = APIRouter(prefix="/api/payments", tags=["Pagamentos manuais"])


class CreateIntentRequest(BaseModel):
    order_code: str = Field(..., min_length=4, max_length=32)
    method: Literal["pix", "card_link", "card_on_delivery"] = "pix"


class SubmitProofRequest(BaseModel):
    order_code: str = Field(..., min_length=4, max_length=32)
    amount_cents: int = Field(..., ge=1)
    proof_reference: str = Field(default="", max_length=180)
    customer_note: str = Field(default="", max_length=1000)
    proof_file_data: Optional[str] = Field(default=None, max_length=2_900_000)


class PaymentLinkRequest(BaseModel):
    order_code: str = Field(..., min_length=4, max_length=32)
    external_url: str = Field(..., min_length=10, max_length=600)
    message: str = Field(default="Segue o link para pagamento do seu pedido.", max_length=1000)


class ReviewPaymentRequest(BaseModel):
    approved: bool
    admin_note: str = Field(default="", max_length=1000)


class ManualPaymentSettingsRequest(BaseModel):
    pix_key: str = Field(default="", max_length=180)
    pix_key_type: str = Field(default="Chave aleatória", max_length=40)
    beneficiary_name: str = Field(default="", max_length=160)
    bank_name: str = Field(default="", max_length=120)
    pix_instructions: str = Field(default="", max_length=1000)


def _get_or_create_settings(db: Session) -> ManualPaymentSettings:
    row = db.query(ManualPaymentSettings).first()
    if row is None:
        row = ManualPaymentSettings()
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


def _serialize_settings(row: ManualPaymentSettings) -> dict:
    return {
        "pix_key": row.pix_key or "",
        "pix_key_type": row.pix_key_type or "Chave aleatória",
        "beneficiary_name": row.beneficiary_name or "",
        "bank_name": row.bank_name or "",
        "pix_instructions": row.pix_instructions or "",
    }


def _serialize_manual_payment(row: ManualPayment) -> dict:
    return {
        "id": row.id,
        "order_code": row.order.order_code if row.order else "",
        "customer_name": row.customer.name if row.customer else "",
        "customer_email": row.customer.email if row.customer else "",
        "method": row.method,
        "kind": row.kind,
        "status": row.status,
        "amount_cents": row.amount_cents,
        "external_url": row.external_url or "",
        "proof_reference": row.proof_reference or "",
        "proof_file_data": row.proof_file_data or "",
        "customer_note": row.customer_note or "",
        "admin_note": row.admin_note or "",
        "created_at": row.created_at.isoformat(),
        "reviewed_at": row.reviewed_at.isoformat() if row.reviewed_at else None,
    }


def _get_order(order_code: str, db: Session) -> Order:
    order = db.query(Order).filter(Order.order_code == order_code).first()
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado.")
    return order


@router.get("/manual/settings")
def get_manual_payment_settings(db: Session = Depends(get_db)):
    """Instruções públicas de Pix. Não expõe dados bancários além dos cadastrados pela loja."""
    return _serialize_settings(_get_or_create_settings(db))


@router.put("/manual/settings")
def update_manual_payment_settings(
    payload: ManualPaymentSettingsRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    row = _get_or_create_settings(db)
    row.pix_key = sanitize_text(payload.pix_key, 180)
    row.pix_key_type = sanitize_text(payload.pix_key_type, 40)
    row.beneficiary_name = sanitize_text(payload.beneficiary_name, 160)
    row.bank_name = sanitize_text(payload.bank_name, 120)
    row.pix_instructions = sanitize_text(payload.pix_instructions, 1000)
    db.commit()
    db.refresh(row)
    return _serialize_settings(row)


@router.post("/manual/intent", status_code=status.HTTP_201_CREATED)
def create_manual_payment_intent(
    payload: CreateIntentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = _get_order(payload.order_code, db)
    if order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Este pedido pertence a outro cliente.")
    if order.payment_status == "approved":
        raise HTTPException(status_code=409, detail="Este pedido já foi marcado como pago.")
    if order.order_status == "cancelled":
        raise HTTPException(status_code=409, detail="Este pedido foi cancelado.")
    existing = (
        db.query(ManualPayment)
        .filter(ManualPayment.order_id == order.id, ManualPayment.customer_id == current_user.id,
                ManualPayment.kind == "intent", ManualPayment.status.in_(["awaiting_payment", "proof_submitted"]))
        .order_by(ManualPayment.id.desc()).first()
    )
    if existing and existing.status == "awaiting_payment" and existing.method == "pix":
        age_seconds = (datetime.now(timezone.utc) - existing.created_at.replace(tzinfo=timezone.utc)).total_seconds() if existing.created_at.tzinfo is None else (datetime.now(timezone.utc) - existing.created_at).total_seconds()
        if age_seconds >= 30 * 60:
            existing.status = "expired"
            db.commit()
            existing = None
    if existing:
        existing.method = payload.method
        db.commit()
        db.refresh(existing)
        return _serialize_manual_payment(existing)
    row = ManualPayment(
        order_id=order.id, customer_id=current_user.id, method=payload.method,
        kind="intent", status="awaiting_payment", amount_cents=order.total_cents,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _serialize_manual_payment(row)


@router.get("/manual/my/{order_code}")
def get_my_manual_payment(
    order_code: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = _get_order(order_code, db)
    if order.user_id != current_user.id and not (current_user.role and current_user.role.name == "admin"):
        raise HTTPException(status_code=403, detail="Sem permissão para visualizar este pagamento.")
    rows = (db.query(ManualPayment).filter(ManualPayment.order_id == order.id)
            .order_by(ManualPayment.id.desc()).all())
    return {
        "order_code": order.order_code, "total_cents": order.total_cents,
        "payment_status": order.payment_status,
        "settings": _serialize_settings(_get_or_create_settings(db)),
        "payments": [_serialize_manual_payment(row) for row in rows],
    }


@router.post("/manual/proof", status_code=status.HTTP_201_CREATED)
def submit_manual_payment_proof(
    payload: SubmitProofRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = _get_order(payload.order_code, db)
    if order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Este pedido pertence a outro cliente.")
    if order.payment_status == "approved":
        raise HTTPException(status_code=409, detail="O pedido já está pago.")
    row = (db.query(ManualPayment).filter(ManualPayment.order_id == order.id,
            ManualPayment.customer_id == current_user.id, ManualPayment.kind == "intent")
            .order_by(ManualPayment.id.desc()).first())
    if not row:
        raise HTTPException(status_code=404, detail="Escolha uma forma de pagamento antes de enviar a confirmação.")
    row.amount_cents = payload.amount_cents
    if not payload.proof_file_data and not payload.proof_reference.strip():
        raise HTTPException(status_code=422, detail="Anexe o comprovante ou informe a referência da transação.")
    row.proof_reference = sanitize_text(payload.proof_reference, 180)
    row.proof_file_data = payload.proof_file_data or ""
    row.customer_note = sanitize_text(payload.customer_note, 1000)
    row.status = "proof_submitted"
    db.commit()
    db.refresh(row)
    return _serialize_manual_payment(row)


@router.post("/manual/link")
def create_and_send_manual_payment_link(
    payload: PaymentLinkRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    order = _get_order(payload.order_code, db)
    if order.payment_status == "approved" or order.order_status == "cancelled":
        raise HTTPException(status_code=409, detail="Não é possível enviar link para este pedido.")
    parsed = urlparse(payload.external_url.strip())
    if parsed.scheme != "https" or not parsed.netloc:
        raise HTTPException(status_code=422, detail="Informe um link HTTPS válido fornecido pelo serviço de pagamento.")

    row = ManualPayment(
        order_id=order.id, customer_id=order.user_id, created_by_id=admin_user.id,
        method="card_link", kind="payment_link", status="link_sent",
        amount_cents=order.total_cents, external_url=payload.external_url.strip(),
    )
    db.add(row)

    conv = db.query(Conversation).filter(Conversation.order_id == order.id).first()
    if conv is None:
        conv = Conversation(customer_id=order.user_id, order_id=order.id, subject=f"Pagamento do pedido {order.order_code}")
        db.add(conv)
        db.flush()
    body = (
        f"{sanitize_text(payload.message, 1000)}\n\n"
        f"Pedido: {order.order_code}\nValor: R$ {order.total_cents / 100:.2f}\n"
        f"Link para pagamento: {payload.external_url.strip()}\n\n"
        "Depois de pagar, volte ao pedido e envie a referência/comprovante para conferência. "
        "A confirmação só acontece após a loja localizar o recebimento."
    )
    db.add(Message(conversation_id=conv.id, sender_id=admin_user.id, sender_role="admin", body=body))
    conv.unread_by_customer += 1
    conv.unread_by_admin = 0
    db.commit()
    db.refresh(row)
    return {"payment": _serialize_manual_payment(row), "message": "Link registrado e enviado no chat do pedido."}


@router.get("/manual/admin/review")
def list_manual_payments_to_review(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    rows = (db.query(ManualPayment).filter(
                ManualPayment.kind == "intent",
                ((ManualPayment.status == "proof_submitted") | ((ManualPayment.method == "card_on_delivery") & (ManualPayment.status == "awaiting_payment")))
            ).order_by(ManualPayment.created_at.asc()).all())
    return [_serialize_manual_payment(row) | {"order_total_cents": row.order.total_cents if row.order else 0} for row in rows]


@router.post("/manual/admin/{payment_id}/review")
def review_manual_payment(
    payment_id: int,
    payload: ReviewPaymentRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    row = db.query(ManualPayment).filter(ManualPayment.id == payment_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Comprovante não encontrado.")
    order = row.order
    is_card_handoff = row.method == "card_on_delivery" and row.status == "awaiting_payment"
    if row.status != "proof_submitted" and not is_card_handoff:
        raise HTTPException(status_code=409, detail="Este pagamento já foi analisado ou não está aguardando conferência.")
    note = sanitize_text(payload.admin_note, 1000)
    if payload.approved:
        if not is_card_handoff and row.amount_cents != order.total_cents:
            raise HTTPException(status_code=409, detail="O valor informado pelo cliente não confere com o total do pedido. Confira antes de aprovar.")
        if order.payment_status == "approved":
            raise HTTPException(status_code=409, detail="Este pedido já está aprovado.")
        if order.order_status == "cancelled":
            raise HTTPException(status_code=409, detail="Pedido cancelado não pode ser aprovado.")
        row.status = "approved"
        order.payment_status = "approved"
        if order.order_status == "awaiting_payment":
            order.order_status = "confirmed"
        confirm_order_reservations(db, order.id)
    else:
        row.status = "rejected"
        # Pedido continua aguardando pagamento; a loja não encontrou confirmação do recebimento.
    row.admin_note = note
    row.reviewed_by_id = admin_user.id
    row.reviewed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(row)
    return {"payment": _serialize_manual_payment(row), "order_payment_status": order.payment_status}
