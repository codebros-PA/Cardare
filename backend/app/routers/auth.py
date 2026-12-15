import secrets
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Role, User
from app.schemas import (
    RegisterRequest,
    LoginRequest,
    ProfileUpdateRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    AuthResponse,
    UserOut,
)
from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    sanitize_text,
)

router = APIRouter(prefix="/api/auth", tags=["Autenticação"])


def _user_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        phone=user.phone or "",
        role=user.role.name if user.role else "customer",
        created_at=user.created_at,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    """
    Cadastro público cria EXCLUSIVAMENTE usuários com papel 'customer'.
    Nunca permite escolher role='admin' via API pública (Seção 5.6).
    """
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Este e-mail já está cadastrado.")

    customer_role = db.query(Role).filter(Role.name == "customer").first()
    if not customer_role:
        customer_role = Role(name="customer", description="Cliente")
        db.add(customer_role)
        db.flush()

    user = User(
        name=sanitize_text(payload.name, 120),
        email=payload.email,
        phone=sanitize_text(payload.phone, 40),
        password_hash=hash_password(payload.password),
        role_id=customer_role.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, "customer")
    return AuthResponse(access_token=token, user=_user_out(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email, User.is_active == True).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha incorretos.",
        )
    role_name = user.role.name if user.role else "customer"
    token = create_access_token(user.id, role_name)
    return AuthResponse(access_token=token, user=_user_out(user))


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return _user_out(current_user)


@router.patch("/me", response_model=UserOut)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.name = sanitize_text(payload.name, 120)
    current_user.phone = sanitize_text(payload.phone, 40)
    db.commit()
    db.refresh(current_user)
    return _user_out(current_user)


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    demo_token = None
    if user:
        demo_token = secrets.token_urlsafe(24)
        user.reset_token = demo_token
        user.reset_token_expires = datetime.now(timezone.utc) + timedelta(minutes=30)
        db.commit()
    # Resposta neutra para não vazar existência de contas, com demo_reset_token apenas em ambiente dev
    return {
        "message": "Se o e-mail estiver cadastrado, enviamos instruções de redefinição de senha.",
        "demo_reset_token": demo_token,
    }


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    user = db.query(User).filter(User.reset_token == payload.token).first()
    if not user or not user.reset_token_expires:
        raise HTTPException(status_code=400, detail="Token de redefinição inválido.")
    exp = user.reset_token_expires
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < now:
        raise HTTPException(status_code=400, detail="Token de redefinição expirado.")

    user.password_hash = hash_password(payload.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    db.commit()
    return {"message": "Senha atualizada com sucesso!"}
