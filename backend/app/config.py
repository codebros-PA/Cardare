import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "Cardare TCG Shop API"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./cardare_tcg.db")
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "dev-secret-change-in-production-cardare-2026")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 dias
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:5173")
    BACKEND_PUBLIC_URL: str = os.getenv("BACKEND_PUBLIC_URL", "http://localhost:8000")
    # Catálogo opcional de produtos lacrados (ETBs, decks, boosters e coleções).
    # A chave permanece somente no backend, nunca no bundle do navegador.
    POKEMON_TCG_API_KEY: str = os.getenv("POKEMON_TCG_API_KEY", "")

    # Reserva de estoque (minutos)
    RESERVATION_TTL_MINUTES: int = 30

    # Admin inicial (apenas seed inicial)
    INITIAL_ADMIN_EMAIL: str = os.getenv("INITIAL_ADMIN_EMAIL", "admin@cardare.demo")
    INITIAL_ADMIN_PASSWORD: str = os.getenv("INITIAL_ADMIN_PASSWORD", "CardareDemo2026!")
    INITIAL_ADMIN_NAME: str = os.getenv("INITIAL_ADMIN_NAME", "Administrador Cardare")

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
