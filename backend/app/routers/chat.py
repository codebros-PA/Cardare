import os
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from starlette.concurrency import run_in_threadpool
from supabase import Client, create_client
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Conversation, Message, Order, Product, User
from app.schemas import SendMessageRequest, StartConversationRequest
from app.security import get_current_user, require_admin, sanitize_text

router = APIRouter(prefix="/api/chat", tags=["Chat"])

CHAT_IMAGES_BUCKET = "chat-images"
MAX_CHAT_IMAGE_SIZE = 5 * 1024 * 1024
IMAGE_CONTENT_TYPES = {
    "image/avif": "avif",
    "image/gif": "gif",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}

supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_KEY")
supabase: Client | None = (
    create_client(supabase_url, supabase_key)
    if supabase_url and supabase_key
    else None
)


def serialize_conversation(conv: Conversation, include_messages: bool = True) -> dict:
    last_msg = conv.messages[-1].body if conv.messages else ""
    data = {
        "id": conv.id,
        "customer_id": conv.customer_id,
        "customer_name": conv.customer.name if conv.customer else "Cliente",
        "customer_email": conv.customer.email if conv.customer else "",
        "order_id": conv.order_id,
        "order_code": conv.order.order_code if conv.order else None,
        "product_id": conv.product_id,
        "product_name": conv.product.name if conv.product else None,
        "subject": conv.subject,
        "unread_by_admin": conv.unread_by_admin,
        "unread_by_customer": conv.unread_by_customer,
        "last_message": last_msg,
        "updated_at": conv.updated_at.isoformat(),
    }
    if include_messages:
        data["messages"] = [
            {
                "id": m.id,
                "sender_id": m.sender_id,
                "sender_role": m.sender_role,
                "sender_name": m.sender.name if m.sender else ("Loja" if m.sender_role == "admin" else "Cliente"),
                "body": m.body,
                "image_url": m.image_url,
                "created_at": m.created_at.isoformat(),
            }
            for m in conv.messages
        ]
    return data


@router.get("/my")
def list_customer_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    convs = (
        db.query(Conversation)
        .filter(Conversation.customer_id == current_user.id)
        .order_by(Conversation.updated_at.desc(), Conversation.id.desc())
        .all()
    )
    changed = False
    for conv in convs:
        if conv.unread_by_customer > 0:
            conv.unread_by_customer = 0
            changed = True
    if changed:
        db.commit()
    return [serialize_conversation(c, include_messages=True) for c in convs]


@router.post("/start", status_code=status.HTTP_201_CREATED)
def start_conversation(
    payload: StartConversationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    clean_body = sanitize_text(payload.message, 1500)
    if not clean_body:
        raise HTTPException(status_code=400, detail="A mensagem não pode estar vazia.")

    if payload.order_id:
        order = db.query(Order).filter(Order.id == payload.order_id, Order.user_id == current_user.id).first()
        if not order:
            raise HTTPException(status_code=404, detail="Pedido não encontrado.")

    if payload.product_id:
        prod = db.query(Product).filter(Product.id == payload.product_id).first()
        if not prod:
            raise HTTPException(status_code=404, detail="Produto não encontrado.")

    # Reutiliza conversa existente para o mesmo contexto (pedido/produto/geral) se houver
    query = db.query(Conversation).filter(Conversation.customer_id == current_user.id)
    if payload.order_id:
        query = query.filter(Conversation.order_id == payload.order_id)
    elif payload.product_id:
        query = query.filter(Conversation.product_id == payload.product_id)
    else:
        query = query.filter(Conversation.order_id.is_(None), Conversation.product_id.is_(None))

    conv = query.first()
    if not conv:
        conv = Conversation(
            customer_id=current_user.id,
            order_id=payload.order_id,
            product_id=payload.product_id,
            subject=sanitize_text(payload.subject, 160) or "Atendimento Cardare",
            unread_by_admin=1,
            unread_by_customer=0,
        )
        db.add(conv)
        db.flush()
    else:
        conv.unread_by_admin += 1

    db.add(
        Message(
            conversation_id=conv.id,
            sender_id=current_user.id,
            sender_role="customer",
            body=clean_body,
        )
    )
    db.commit()
    db.refh(conv)
    return serialize_conversation(conv, include_messages=True)


@router.get("/{conversation_id}")
def get_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversa não encontrada.")

    is_admin = current_user.role and current_user.role.name == "admin"
    if not is_admin and conv.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Você não tem acesso a esta conversa.")

    if is_admin and conv.unread_by_admin > 0:
        conv.unread_by_admin = 0
        db.commit()
    elif not is_admin and conv.unread_by_customer > 0:
        conv.unread_by_customer = 0
        db.commit()

    return serialize_conversation(conv, include_messages=True)


@router.post("/{conversation_id}/messages", status_code=status.HTTP_201_CREATED)
def send_message(
    conversation_id: int,
    payload: SendMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversa não encontrada.")

    is_admin = current_user.role and current_user.role.name == "admin"
    if not is_admin and conv.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Sem permissão para enviar mensagem nesta conversa.")

    clean_body = sanitize_text(payload.body, 1500)
    if not clean_body:
        raise HTTPException(status_code=400, detail="A mensagem não pode estar vazia.")

    sender_role = "admin" if is_admin else "customer"
    db.add(
        Message(
            conversation_id=conv.id,
            sender_id=current_user.id,
            sender_role=sender_role,
            body=clean_body,
        )
    )
    if is_admin:
        conv.unread_by_customer += 1
        conv.unread_by_admin = 0
    else:
        conv.unread_by_admin += 1
        conv.unread_by_customer = 0

    db.commit()
    db.refh(conv)
    return serialize_conversation(conv, include_messages=True)


def _upload_chat_image(path: str, image_bytes: bytes, content_type: str) -> str:
    if supabase is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="O armazenamento de imagens do chat não está configurado.",
        )

    storage = supabase.storage.from_(CHAT_IMAGES_BUCKET)
    
    # Tratamento de exceções no upload para o Supabase Storage para evitar erros 500 genéricos
    try:
        # A flag "upsert": "true" evita erros caso uma requisição com o mesmo UUID seja refeita
        res = storage.upload(
            path,
            image_bytes,
            file_options={"content-type": content_type, "upsert": "true"},
        )
    except Exception as e:
        print(f"Erro no Supabase Storage: {str(e)}") # Log no console do Render
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Falha ao salvar a imagem no servidor remoto.",
        )

    # Se a resposta (res) estiver vazia ou contiver um erro detectável
    if not res:
         raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="O servidor remoto não respondeu ao envio da imagem.",
        )
        
    return storage.get_public_url(path)


@router.post("/{conversation_id}/messages/image", status_code=status.HTTP_201_CREATED)
async def send_image_message(
    conversation_id: int,
    file: UploadFile = File(...),
    body: str = Form(default=""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversa não encontrada.")

    is_admin = current_user.role and current_user.role.name == "admin"
    if not is_admin and conv.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Sem permissão para enviar mensagem nesta conversa.")

    content_type = file.content_type or ""
    extension = IMAGE_CONTENT_TYPES.get(content_type)
    if not extension:
        raise HTTPException(status_code=415, detail="Formato de imagem não suportado.")

    image_bytes = await file.read(MAX_CHAT_IMAGE_SIZE + 1)
    if not image_bytes:
        raise HTTPException(status_code=400, detail="O arquivo de imagem está vazio.")
    if len(image_bytes) > MAX_CHAT_IMAGE_SIZE:
        raise HTTPException(status_code=413, detail="A imagem deve ter no máximo 5 MB.")

    image_path = f"{uuid.uuid4()}.{extension}"
    image_url = await run_in_threadpool(
        _upload_chat_image, image_path, image_bytes, content_type
    )

    sender_role = "admin" if is_admin else "customer"
    db.add(
        Message(
            conversation_id=conv.id,
            sender_id=current_user.id,
            sender_role=sender_role,
            body=sanitize_text(body, 1500) or "Imagem",
            image_url=image_url,
        )
    )
    if is_admin:
        conv.unread_by_customer += 1
        conv.unread_by_admin = 0
    else:
        conv.unread_by_admin += 1
        conv.unread_by_customer = 0

    db.commit()
    db.refh(conv)
    return serialize_conversation(conv, include_messages=True)


@router.get("/admin/inbox")
def admin_inbox(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    convs = (
        db.query(Conversation)
        .order_by(Conversation.unread_by_admin.desc(), Conversation.updated_at.desc())
        .all()
    )
    return [serialize_conversation(c, include_messages=True) for c in convs]
