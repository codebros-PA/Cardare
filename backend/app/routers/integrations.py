from fastapi import APIRouter, Depends, Query
from fastapi.responses import PlainTextResponse, Response
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import Product, User
from app.security import require_admin
from app.services.tcgdex_service import search_tcgdex_cards

router = APIRouter(tags=["Integrações e SEO"])


@router.get("/api/admin/tcgdex/search")
async def admin_tcgdex_lookup(
    q: str = Query(..., min_length=2, max_length=80),
    lang: str = Query(default="pt", pattern="^(pt|en|ja)$"),
    admin_user: User = Depends(require_admin),
):
    """
    Busca auxiliar de metadados de cartas Pokémon via TCGdex API (Seção 11).
    Nunca grava preço ou estoque automático; apenas sugere nome/número ao admin.
    """
    cards = await search_tcgdex_cards(q, lang=lang)
    return {"results": cards}


@router.get("/robots.txt", response_class=PlainTextResponse)
def robots_txt():
    base = settings.FRONTEND_URL.rstrip("/")
    return (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /admin\n"
        "Disallow: /minha-conta\n"
        "Disallow: /checkout\n"
        f"Sitemap: {base}/sitemap.xml\n"
    )


@router.get("/sitemap.xml")
def sitemap_xml(db: Session = Depends(get_db)):
    base = settings.FRONTEND_URL.rstrip("/")
    static_paths = ["/", "/catalogo", "/sobre", "/contato", "/privacidade", "/termos", "/entrega", "/trocas"]
    urls = [f"<url><loc>{base}{p}</loc><changefreq>weekly</changefreq></url>" for p in static_paths]

    products = db.query(Product).filter(Product.status == "published").all()
    for prod in products:
        urls.append(
            f"<url><loc>{base}/produto/{prod.slug}</loc><changefreq>daily</changefreq></url>"
        )

    xml_content = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        + "".join(urls)
        + "</urlset>"
    )
    return Response(content=xml_content, media_type="application/xml")
