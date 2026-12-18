import time
from collections import defaultdict
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy import inspect, text
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import admin, auth, catalog, chat, integrations, orders, payments
from app.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.ENVIRONMENT.lower() == "production":
        if (
            not settings.INITIAL_ADMIN_EMAIL
            or not settings.INITIAL_ADMIN_PASSWORD
            or settings.INITIAL_ADMIN_EMAIL.lower().endswith("@cardare.demo")
            or settings.INITIAL_ADMIN_PASSWORD == "CardareDemo2026!"
        ):
            raise RuntimeError("Defina INITIAL_ADMIN_EMAIL e INITIAL_ADMIN_PASSWORD próprios nos secrets de produção.")
        if settings.JWT_SECRET_KEY == "dev-secret-change-in-production-cardare-2026":
            raise RuntimeError("Defina JWT_SECRET_KEY seguro nos secrets de produção.")
    Base.metadata.create_all(bind=engine)
    # Migração leve e compatível com SQLite/PostgreSQL para instalações já existentes.
    about_columns = {
        "about_heading": "VARCHAR(180) DEFAULT 'Uma loja feita por quem ama Pokémon TCG.'",
        "about_intro": "TEXT DEFAULT ''",
        "about_story": "TEXT DEFAULT ''",
        "owner_name": "VARCHAR(120) DEFAULT ''",
        "owner_role": "VARCHAR(120) DEFAULT 'Proprietário'",
        "owner_bio": "TEXT DEFAULT ''",
        "owner_photo_url": "VARCHAR(600) DEFAULT ''",
        "owner_quote": "VARCHAR(300) DEFAULT ''",
        "owner_highlights": "TEXT DEFAULT ''",
    }
    with engine.begin() as conn:
        existing_columns = {col["name"] for col in inspect(conn).get_columns("store_settings")}
        for column_name, column_type in about_columns.items():
            if column_name not in existing_columns:
                conn.execute(text(f"ALTER TABLE store_settings ADD COLUMN {column_name} {column_type}"))

        # Campos V4: custo real do estoque, custo congelado no pedido e comprovante privado.
        migrations = {
            "products": {"cost_cents": "INTEGER NOT NULL DEFAULT 0"},
            "order_items": {"unit_cost_cents": "INTEGER NOT NULL DEFAULT 0"},
            "manual_payments": {"proof_file_data": "TEXT DEFAULT ''"},
            "messages": {"image_url": "TEXT"},
        }
        for table_name, columns in migrations.items():
            current = {col["name"] for col in inspect(conn).get_columns(table_name)}
            for column_name, column_type in columns.items():
                if column_name not in current:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {column_type}"))
        if conn.dialect.name == "postgresql":
            conn.execute(text("ALTER TABLE products ALTER COLUMN image_url TYPE TEXT"))
            conn.execute(text("ALTER TABLE store_settings ALTER COLUMN owner_photo_url TYPE TEXT"))
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="API e Backend completo da Cardare TCG Shop — Mobile-First Pokémon TCG E-commerce",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rate limiting simples em memória para proteger endpoints sensíveis (Seção 14.1)
_RATE_BUCKETS = defaultdict(list)


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    path = request.url.path
    if path.startswith("/api/auth/") or path.startswith("/api/chat/"):
        client_ip = request.client.host if request.client else "unknown"
        now = time.time()
        window = [ts for ts in _RATE_BUCKETS[client_ip] if now - ts < 60]
        if len(window) >= 60:
            return JSONResponse(
                status_code=429,
                content={"detail": "Muitas requisições em pouco tempo. Aguarde alguns segundos."},
            )
        window.append(now)
        _RATE_BUCKETS[client_ip] = window
    return await call_next(request)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "Cardare TCG Shop", "environment": settings.ENVIRONMENT}


app.include_router(auth.router)
app.include_router(catalog.router)
app.include_router(orders.router)
app.include_router(payments.router)
app.include_router(chat.router)
app.include_router(admin.router)
app.include_router(integrations.router)

# Servir frontend compilado em produção (quando frontend/dist existir)
STATIC_DIR = Path(__file__).resolve().parent.parent / "static_dist"
if STATIC_DIR.exists():
    assets_dir = STATIC_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        candidate = STATIC_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(STATIC_DIR / "index.html"))
