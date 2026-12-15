import time
from collections import defaultdict
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import admin, auth, catalog, chat, integrations, orders, payments
from app.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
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
