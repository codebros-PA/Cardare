from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import PlainTextResponse, Response
import httpx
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


@router.get("/api/admin/sealed-products/search")
async def admin_sealed_product_lookup(
    q: str = Query(..., min_length=2, max_length=100),
    admin_user: User = Depends(require_admin),
):
    """Busca produtos lacrados em catálogo externo; a chave fica protegida no backend.

    A fonte é independente e não é uma API oficial da The Pokémon Company.
    Preços e estoque da loja nunca são preenchidos automaticamente.
    """
    api_key = settings.POKEMON_TCG_API_KEY.strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail=(
                "Busca de produtos lacrados ainda não configurada. Crie uma chave em "
                "pokemontcgapi.com e defina POKEMON_TCG_API_KEY nos secrets do backend."
            ),
        )

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            response = await client.get(
                "https://api.pokemontcgapi.com/v1/sealed",
                params={"q": q.strip(), "limit": 50, "lang": "en"},
                headers={"X-Api-Key": api_key},
            )
        if response.status_code == 401:
            raise HTTPException(status_code=502, detail="A chave do catálogo externo é inválida ou expirou.")
        if response.status_code == 429:
            raise HTTPException(status_code=503, detail="O limite temporário da API de produtos lacrados foi atingido. Tente mais tarde.")
        response.raise_for_status()
        payload = response.json()
        rows = payload.get("data", []) if isinstance(payload, dict) else []
        results = []
        for item in rows[:50]:
            if not isinstance(item, dict):
                continue
            results.append({
                "product_id": str(item.get("id") or item.get("sku") or ""),
                "sku": str(item.get("sku") or item.get("id") or ""),
                "name": str(item.get("name") or ""),
                "kind": str(item.get("kind") or ""),
                "set_name": str(item.get("set_name") or ""),
                "set_code": str(item.get("set_code") or ""),
                "image_url": str(item.get("image_url") or ""),
                "release_date": item.get("release_date"),
                "pack_count": item.get("pack_count"),
                "languages": item.get("languages") or [],
            })
        return {"results": results, "total_count": (payload.get("meta") or {}).get("total_count", len(results))}
    except HTTPException:
        raise
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Não foi possível consultar o catálogo de produtos lacrados agora.") from exc
    except (ValueError, TypeError):
        raise HTTPException(status_code=502, detail="A API de produtos lacrados retornou uma resposta inválida.")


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
