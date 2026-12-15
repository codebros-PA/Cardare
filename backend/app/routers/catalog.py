from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import (
    Category, Game, Product, ProductInterestRequest, StoreSettings, User
)
from app.schemas import ProductOut
from app.security import get_current_user, sanitize_text
from app.services.inventory_service import release_expired_reservations

router = APIRouter(prefix="/api/catalog", tags=["Catálogo"])


def serialize_product(p: Product) -> dict:
    effective = p.promo_price_cents if (p.promo_price_cents and p.promo_price_cents < p.price_cents) else p.price_cents
    return ProductOut(
        id=p.id,
        sku=p.sku,
        name=p.name,
        slug=p.slug,
        description=p.description or "",
        category_id=p.category_id,
        category_name=p.category.name if p.category else "",
        category_slug=p.category.slug if p.category else "",
        game_id=p.game_id,
        game_name=p.game.name if p.game else "Pokémon TCG",
        price_cents=p.price_cents,
        cost_cents=p.cost_cents or 0,
        promo_price_cents=p.promo_price_cents,
        effective_price_cents=effective,
        stock_qty=p.stock_qty,
        status=p.status,
        featured=p.featured,
        tag=p.tag or "",
        card_number=p.card_number or "",
        set_name=p.set_name or "",
        rarity=p.rarity or "",
        condition=p.condition or "",
        language=p.language or "",
        finish=p.finish or "",
        condition_notes=p.condition_notes or "",
        image_url=p.image_url or "",
        external_tcgdex_id=p.external_tcgdex_id or "",
        cover_gradient=p.cover_gradient or "linear-gradient(145deg,#4932a5,#a993ed)",
        glyph=p.glyph or "✦",
    ).model_dump()


@router.get("/store-info")
def get_store_info(db: Session = Depends(get_db)):
    st = db.query(StoreSettings).first()
    if not st:
        st = StoreSettings()
        db.add(st)
        db.commit()
        db.refresh(st)
    return {
        "store_name": st.store_name,
        "tagline": st.tagline,
        "legal_name": st.legal_name,
        "cnpj": st.cnpj,
        "address_line": st.address_line,
        "access_instructions": st.access_instructions,
        "opening_hours": st.opening_hours,
        "whatsapp_number": st.whatsapp_number,
        "whatsapp_display": st.whatsapp_display,
        "instagram_handle": st.instagram_handle,
        "contact_email": st.contact_email,
        "maps_url": st.maps_url,
        "pickup_enabled": st.pickup_enabled,
        "pickup_instructions": st.pickup_instructions,
        "local_delivery_enabled": st.local_delivery_enabled,
        "local_delivery_fee_cents": st.local_delivery_fee_cents,
        "national_shipping_enabled": st.national_shipping_enabled,
        "national_shipping_fee_cents": st.national_shipping_fee_cents,
        "about_heading": st.about_heading,
        "about_intro": st.about_intro,
        "about_story": st.about_story,
        "owner_name": st.owner_name,
        "owner_role": st.owner_role,
        "owner_bio": st.owner_bio,
        "owner_photo_url": st.owner_photo_url,
        "owner_quote": st.owner_quote,
        "owner_highlights": st.owner_highlights,
    }


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(Category).order_by(Category.sort_order.asc(), Category.id.asc()).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "slug": c.slug,
            "icon": c.icon,
            "subtitle": c.subtitle,
            "sort_order": c.sort_order,
        }
        for c in cats
    ]


@router.get("/games")
def list_games(db: Session = Depends(get_db)):
    games = db.query(Game).filter(Game.active == True).all()
    return [{"id": g.id, "name": g.name, "slug": g.slug} for g in games]


@router.get("/products")
def list_products(
    q: str = Query(default="", max_length=120),
    category: str = Query(default=""),
    condition: str = Query(default=""),
    language: str = Query(default=""),
    rarity: str = Query(default=""),
    finish: str = Query(default=""),
    in_stock: bool = Query(default=False),
    promo_only: bool = Query(default=False),
    featured_only: bool = Query(default=False),
    min_price_cents: Optional[int] = Query(default=None, ge=0),
    max_price_cents: Optional[int] = Query(default=None, ge=0),
    sort: str = Query(default="featured"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=60),
    db: Session = Depends(get_db),
):
    release_expired_reservations(db)

    query = db.query(Product).filter(Product.status == "published")

    clean_q = q.strip()
    if clean_q:
        like_term = f"%{clean_q}%"
        query = query.filter(
            or_(
                Product.name.ilike(like_term),
                Product.sku.ilike(like_term),
                Product.card_number.ilike(like_term),
                Product.set_name.ilike(like_term),
                Product.description.ilike(like_term),
            )
        )

    if category and category.lower() != "todos":
        cat_obj = (
            db.query(Category)
            .filter(or_(Category.slug == category, Category.name == category))
            .first()
        )
        if cat_obj:
            query = query.filter(Product.category_id == cat_obj.id)

    if condition:
        query = query.filter(Product.condition == condition)
    if language:
        query = query.filter(Product.language == language)
    if rarity:
        query = query.filter(Product.rarity == rarity)
    if finish:
        query = query.filter(Product.finish == finish)
    if in_stock:
        query = query.filter(Product.stock_qty > 0)
    if promo_only:
        query = query.filter(Product.promo_price_cents.isnot(None))
    if featured_only:
        query = query.filter(Product.featured == True)
    if min_price_cents is not None:
        query = query.filter(Product.price_cents >= min_price_cents)
    if max_price_cents is not None:
        query = query.filter(Product.price_cents <= max_price_cents)

    if sort == "price_asc":
        query = query.order_by(Product.price_cents.asc(), Product.id.desc())
    elif sort == "price_desc":
        query = query.order_by(Product.price_cents.desc(), Product.id.desc())
    elif sort == "az":
        query = query.order_by(Product.name.asc())
    elif sort == "newest":
        query = query.order_by(Product.created_at.desc(), Product.id.desc())
    else:
        query = query.order_by(Product.featured.desc(), Product.id.desc())

    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [serialize_product(p) for p in items],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.get("/products/{slug_or_id}")
def get_product_detail(slug_or_id: str, db: Session = Depends(get_db)):
    release_expired_reservations(db)
    query = db.query(Product).filter(Product.status == "published")
    if slug_or_id.isdigit():
        product = query.filter(Product.id == int(slug_or_id)).first()
    else:
        product = query.filter(Product.slug == slug_or_id).first()

    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado ou indisponível.")
    return serialize_product(product)


@router.post("/products/{product_id}/interest", status_code=201)
def register_product_interest(
    product_id: int,
    note: str = "",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Registra 'Tenho interesse' quando o produto está esgotado (Seção 6.6)."""
    product = db.query(Product).filter(Product.id == product_id, Product.status == "published").first()
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado.")

    existing = (
        db.query(ProductInterestRequest)
        .filter(
            ProductInterestRequest.product_id == product.id,
            ProductInterestRequest.user_id == current_user.id,
            ProductInterestRequest.status == "open",
        )
        .first()
    )
    if existing:
        return {"message": "Seu interesse neste item já está registrado com a equipe!", "id": existing.id}

    req = ProductInterestRequest(
        product_id=product.id,
        user_id=current_user.id,
        status="open",
        note=sanitize_text(note, 255),
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return {
        "message": "Interesse registrado! A equipe da Cardare poderá entrar em contato quando houver reposição.",
        "id": req.id,
    }
