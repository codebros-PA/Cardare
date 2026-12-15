from sqlalchemy.orm import Session
from app.config import settings
from app.models import (
    Role, User, Category, Game, Product, InventoryMovement, StoreSettings
)
from app.security import hash_password


def seed_database(db: Session) -> None:
    # 1. Roles
    admin_role = db.query(Role).filter(Role.name == "admin").first()
    if not admin_role:
        admin_role = Role(name="admin", description="Administrador da Cardare TCG Shop")
        db.add(admin_role)

    customer_role = db.query(Role).filter(Role.name == "customer").first()
    if not customer_role:
        customer_role = Role(name="customer", description="Cliente da loja")
        db.add(customer_role)
    db.flush()

    # 2. Admin inicial (credenciais definidas por variáveis de ambiente)
    if not db.query(User).filter(User.email == settings.INITIAL_ADMIN_EMAIL).first():
        db.add(
            User(
                name=settings.INITIAL_ADMIN_NAME,
                email=settings.INITIAL_ADMIN_EMAIL,
                phone="+55 (61) 9891-1356",
                password_hash=hash_password(settings.INITIAL_ADMIN_PASSWORD),
                role_id=admin_role.id,
            )
        )


    # 3. Store Settings
    if not db.query(StoreSettings).first():
        db.add(StoreSettings())

    # 4. Games
    pokemon_game = db.query(Game).filter(Game.slug == "pokemon-tcg").first()
    if not pokemon_game:
        pokemon_game = Game(name="Pokémon TCG", slug="pokemon-tcg", active=True)
        db.add(pokemon_game)
    db.flush()

    # 5. Categories
    categories_seed = [
        ("Cartas avulsas", "cartas-avulsas", "🃏", "Singles e raridades", 1),
        ("Produtos lacrados", "produtos-lacrados", "📦", "Boxes e coleções", 2),
        ("Boosters", "boosters", "✨", "Abra novos pacotes", 3),
        ("Decks", "decks", "🎴", "Prontos para jogar", 4),
        ("Acessórios", "acessorios", "🧰", "Proteja sua coleção", 5),
        ("Códigos digitais", "codigos-digitais", "⌘", "Pokémon TCG Live", 6),
    ]
    cat_map = {}
    for name, slug, icon, subtitle, order in categories_seed:
        cat = db.query(Category).filter(Category.slug == slug).first()
        if not cat:
            cat = Category(name=name, slug=slug, icon=icon, subtitle=subtitle, sort_order=order)
            db.add(cat)
            db.flush()
        cat_map[slug] = cat

    # 6. Catálogo inicialmente vazio: o administrador cadastra o estoque real.
    db.commit()
