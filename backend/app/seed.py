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

    # 2. Admin inicial + Cliente de demonstração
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

    if not db.query(User).filter(User.email == "cliente@cardaretcg.com").first():
        db.add(
            User(
                name="Mariana Costa (Cliente Demo)",
                email="cliente@cardaretcg.com",
                phone="(61) 99999-0000",
                password_hash=hash_password("Cliente@123"),
                role_id=customer_role.id,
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

    # 6. Produtos iniciais (somente se catálogo vazio)
    if db.query(Product).count() == 0:
        products_seed = [
            {
                "sku": "PKM-SV03-125",
                "name": "Charizard ex — Obsidiana em Chamas (125/197)",
                "slug": "charizard-ex-obsidiana-em-chamas-125",
                "description": "Carta avulsa Pokémon TCG. Conferida manualmente pela equipe Cardare quanto à autenticidade, bordas e superfície.",
                "category_id": cat_map["cartas-avulsas"].id,
                "price_cents": 8990,
                "promo_price_cents": 7490,
                "stock_qty": 2,
                "featured": True,
                "tag": "Destaque",
                "card_number": "125/197",
                "set_name": "Obsidiana em Chamas",
                "rarity": "Ultra Rara",
                "condition": "Near Mint",
                "language": "Português",
                "finish": "Holo Foil",
                "glyph": "🔥",
                "cover_gradient": "linear-gradient(145deg,#4932a5,#a993ed)",
            },
            {
                "sku": "PKM-BST-SV08",
                "name": "Booster Avulso Pokémon — Fagulhas Impetuosas",
                "slug": "booster-pokemon-fagulhas-impetuosas",
                "description": "Pacote lacrado contendo 6 cartas oficiais Copag em português.",
                "category_id": cat_map["boosters"].id,
                "price_cents": 1990,
                "promo_price_cents": None,
                "stock_qty": 24,
                "featured": True,
                "tag": "Popular",
                "card_number": "",
                "set_name": "Fagulhas Impetuosas",
                "rarity": "Lacrado",
                "condition": "Lacrado",
                "language": "Português",
                "finish": "Lacrado",
                "glyph": "⚡",
                "cover_gradient": "linear-gradient(145deg,#402b8e,#eecc4e)",
            },
            {
                "sku": "PKM-BOX-ETB01",
                "name": "Coleção Treinador Avançado — Coroa Estelar",
                "slug": "colecao-treinador-avancado-coroa-estelar",
                "description": "Elite Trainer Box lacrada com boosters, sleeves temáticos, dados de dano e carta promocional.",
                "category_id": cat_map["produtos-lacrados"].id,
                "price_cents": 32990,
                "promo_price_cents": 29990,
                "stock_qty": 3,
                "featured": True,
                "tag": "Lacrado",
                "card_number": "",
                "set_name": "Coroa Estelar",
                "rarity": "Coleção Especial",
                "condition": "Lacrado",
                "language": "Português",
                "finish": "Lacrado",
                "glyph": "👑",
                "cover_gradient": "linear-gradient(145deg,#27204d,#906ce4)",
            },
            {
                "sku": "PKM-DCK-LIGA",
                "name": "Baralho Batalha de Liga — Gardevoir ex",
                "slug": "baralho-batalha-de-liga-gardevoir-ex",
                "description": "Deck competitivo de 60 cartas pronto para jogar na liga local ou torneios.",
                "category_id": cat_map["decks"].id,
                "price_cents": 14990,
                "promo_price_cents": None,
                "stock_qty": 5,
                "featured": True,
                "tag": "Pronto p/ Jogar",
                "card_number": "",
                "set_name": "Deck de Liga",
                "rarity": "Deck Completo",
                "condition": "Lacrado",
                "language": "Português",
                "finish": "Lacrado",
                "glyph": "🔮",
                "cover_gradient": "linear-gradient(145deg,#5140ab,#dfc95a)",
            },
            {
                "sku": "ACC-DBOX-PURP",
                "name": "Deck Box Cardare Edition — Roxa (100+ cartas)",
                "slug": "deck-box-roxa-100-cartas",
                "description": "Caixa rígida para armazenamento seguro de decks com double sleeve.",
                "category_id": cat_map["acessorios"].id,
                "price_cents": 4990,
                "promo_price_cents": None,
                "stock_qty": 8,
                "featured": False,
                "tag": "",
                "card_number": "",
                "set_name": "Acessórios",
                "rarity": "Acessório",
                "condition": "Novo",
                "language": "—",
                "finish": "Fosco",
                "glyph": "▣",
                "cover_gradient": "linear-gradient(145deg,#5a3ea6,#bba9f6)",
            },
            {
                "sku": "DIG-TCGL-10",
                "name": "Pacote 10 Códigos Digitais — Pokémon TCG Live",
                "slug": "pacote-10-codigos-digitais-tcg-live",
                "description": "Códigos digitais oficiais. Após a aprovação do pagamento, a equipe envia os códigos diretamente no chat do pedido.",
                "category_id": cat_map["codigos-digitais"].id,
                "price_cents": 1290,
                "promo_price_cents": None,
                "stock_qty": 15,
                "featured": False,
                "tag": "Digital",
                "card_number": "",
                "set_name": "Pokémon TCG Live",
                "rarity": "Código Digital",
                "condition": "Digital",
                "language": "Português",
                "finish": "Digital",
                "glyph": "⌘",
                "cover_gradient": "linear-gradient(145deg,#28254b,#6f68ad)",
            },
            {
                "sku": "PKM-151-172",
                "name": "Pikachu Illustration Rare — Escarlate e Violeta 151 (173/165)",
                "slug": "pikachu-illustration-rare-151-173",
                "description": "Carta rara ilustrada da coleção especial 151. Condição Near Mint verificada.",
                "category_id": cat_map["cartas-avulsas"].id,
                "price_cents": 11900,
                "promo_price_cents": None,
                "stock_qty": 1,
                "featured": False,
                "tag": "Unidade Única",
                "card_number": "173/165",
                "set_name": "Escarlate e Violeta — 151",
                "rarity": "Ilustração Rara",
                "condition": "Near Mint",
                "language": "Português",
                "finish": "Full Art",
                "glyph": "✦",
                "cover_gradient": "linear-gradient(145deg,#6246be,#e9c85c)",
            },
            {
                "sku": "PKM-151-006",
                "name": "Blastoise ex Special Illustration — 151 (200/165)",
                "slug": "blastoise-ex-sir-151-200",
                "description": "Item colecionável esgotado no momento. Use o botão 'Tenho interesse' para avisar a loja que você procura esta carta.",
                "category_id": cat_map["cartas-avulsas"].id,
                "price_cents": 24990,
                "promo_price_cents": None,
                "stock_qty": 0,
                "featured": False,
                "tag": "Procurada",
                "card_number": "200/165",
                "set_name": "Escarlate e Violeta — 151",
                "rarity": "Ilustração Rara Especial",
                "condition": "Near Mint",
                "language": "Português",
                "finish": "Texturizada",
                "glyph": "💧",
                "cover_gradient": "linear-gradient(145deg,#1f3a8a,#60a5fa)",
            },
        ]
        for item in products_seed:
            prod = Product(game_id=pokemon_game.id, status="published", **item)
            db.add(prod)
            db.flush()
            db.add(
                InventoryMovement(
                    product_id=prod.id,
                    delta_qty=prod.stock_qty,
                    previous_qty=0,
                    new_qty=prod.stock_qty,
                    reason="initial_seed",
                    note="Carga inicial do catálogo Cardare TCG Shop",
                )
            )
    db.commit()
