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
    # Scrydex: catálogo atual de cartas e produtos lacrados (API de terceiros, não oficial Pokémon).
    SCRYDEX_API_KEY: str = os.getenv("SCRYDEX_API_KEY", os.getenv("POKEMON_TCG_API_KEY", ""))
    SCRYDEX_TEAM_ID: str = os.getenv("SCRYDEX_TEAM_ID", "")
    POKEMON_TCG_API_KEY: str = os.getenv("POKEMON_TCG_API_KEY", "")  # compatibilidade com V5
    # Melhor Envio: usar token de acesso OAuth gerado no painel da loja.
    MELHOR_ENVIO_TOKEN: str = os.getenv("MELHOR_ENVIO_TOKEN", "")
    MELHOR_ENVIO_MODE: str = os.getenv("MELHOR_ENVIO_MODE", "sandbox")
    SHIPPING_ORIGIN_ZIP: str = os.getenv("SHIPPING_ORIGIN_ZIP", "72871061")
    SHIPPING_ORIGIN_NAME: str = os.getenv("SHIPPING_ORIGIN_NAME", "Cardare TCG Shop")
    SHIPPING_ORIGIN_PHONE: str = os.getenv("SHIPPING_ORIGIN_PHONE", "")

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
