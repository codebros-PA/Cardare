from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import PlainTextResponse, Response
import httpx
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import Product, User
from app.security import require_admin, get_current_user
from app.services.tcgdex_service import search_tcgdex_cards, get_tcgdex_card

router = APIRouter(tags=["Integrações e SEO"])


@router.get("/api/admin/tcgdex/search")
async def admin_tcgdex_lookup(
    q: str = Query(..., min_length=2, max_length=80),
    lang: str = Query(default="pt", pattern="^(pt|en|ja)$"),
    admin_user: User = Depends(require_admin),
):
    """Busca cartas por nome, combinando idioma pt/en e fallback de filtro."""
    try:
        return {"results": await search_tcgdex_cards(q, lang=lang)}
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="TCGdex indisponível no momento. Tente novamente em instantes.") from exc


@router.get("/api/admin/tcgdex/card/{card_id:path}")
async def admin_tcgdex_card_detail(
    card_id: str,
    lang: str = Query(default="pt", pattern="^(pt|en|ja)$"),
    admin_user: User = Depends(require_admin),
):
    try:
        card = await get_tcgdex_card(card_id, lang=lang)
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=404, detail="Não foi possível localizar os detalhes desta impressão na TCGdex.") from exc
    return {"card": card}


@router.get("/api/admin/sealed-products/search")
async def admin_sealed_product_lookup(
    q: str = Query(..., min_length=2, max_length=100),
    admin_user: User = Depends(require_admin),
):
    """Pesquisa produtos lacrados pelo Scrydex. Requer API key e Team ID privados."""
    if not (settings.SCRYDEX_API_KEY or settings.POKEMON_TCG_API_KEY).strip() or not settings.SCRYDEX_TEAM_ID.strip():
        raise HTTPException(status_code=503, detail="Configure SCRYDEX_API_KEY (ou a variável legada POKEMON_TCG_API_KEY) e SCRYDEX_TEAM_ID nos secrets do backend para ativar o catálogo de ETBs, boosters e decks.")
    term = q.strip().replace('"', '\\"')
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                "https://api.scrydex.com/pokemon/v1/sealed",
                params={"q": f'name:"{term}"', "page": 1, "page_size": 50},
                headers={"X-Api-Key": (settings.SCRYDEX_API_KEY or settings.POKEMON_TCG_API_KEY), "X-Team-ID": settings.SCRYDEX_TEAM_ID, "Accept": "application/json"},
            )
        if response.status_code in (401, 403):
            raise HTTPException(status_code=502, detail="Credenciais Scrydex inválidas ou sem permissão para produtos lacrados.")
        if response.status_code == 429:
            raise HTTPException(status_code=503, detail="Limite de consultas Scrydex atingido. Tente novamente mais tarde.")
        response.raise_for_status()
        payload = response.json()
        rows = payload.get("data", []) if isinstance(payload, dict) else []
        results = []
        for item in rows[:50]:
            if not isinstance(item, dict):
                continue
            images = item.get("images") or []
            front = next((img for img in images if isinstance(img, dict) and img.get("type") == "front"), images[0] if images else {})
            expansion = item.get("expansion") or {}
            results.append({
                "product_id": str(item.get("id") or ""), "sku": str(item.get("id") or ""),
                "name": str(item.get("name") or ""), "kind": str(item.get("type") or "Produto lacrado"),
                "set_name": str(expansion.get("name") or ""), "set_code": str(expansion.get("id") or ""),
                "image_url": str((front or {}).get("large") or (front or {}).get("medium") or ""),
                "release_date": expansion.get("release_date"), "pack_count": None,
                "languages": [item.get("language")] if item.get("language") else [],
            })
        return {"results": results, "total_count": payload.get("totalCount", len(results)) if isinstance(payload, dict) else len(results)}
    except HTTPException:
        raise
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Não foi possível consultar o catálogo Scrydex agora.") from exc
    except (ValueError, TypeError):
        raise HTTPException(status_code=502, detail="O catálogo Scrydex retornou uma resposta inválida.")


@router.post("/api/shipping/quote")
async def quote_shipping(payload: dict, current_user: User = Depends(get_current_user)):
    """Cotação Melhor Envio. Usa token privado; sem token, não inventa preço."""
    token = settings.MELHOR_ENVIO_TOKEN.strip()
    if not token:
        raise HTTPException(status_code=503, detail="Frete automático ainda não está ativo. Configure MELHOR_ENVIO_TOKEN no backend.")
    cep = "".join(ch for ch in str(payload.get("to_zip_code", "")) if ch.isdigit())
    if len(cep) != 8:
        raise HTTPException(status_code=422, detail="Informe um CEP de destino válido.")
    products = payload.get("products") or [{"id": "cardare-order", "width": 20, "height": 4, "length": 15, "weight": 0.35, "insurance_value": 100, "quantity": 1}]
    body = {"from": {"postal_code": settings.SHIPPING_ORIGIN_ZIP}, "to": {"postal_code": cep}, "products": products, "options": {"receipt": False, "own_hand": False}}
    base = "https://sandbox.melhorenvio.com.br" if settings.MELHOR_ENVIO_MODE.lower() == "sandbox" else "https://melhorenvio.com.br"
    try:
        async with httpx.AsyncClient(timeout=18.0) as client:
            response = await client.post(f"{base}/api/v2/me/shipment/calculate", json=body, headers={"Authorization": f"Bearer {token}", "Accept": "application/json", "Content-Type": "application/json", "User-Agent": "CardareTCGShop/2.2 (contato@cardaretcg.com)"})
        if response.status_code in (401, 403):
            raise HTTPException(status_code=502, detail="Token Melhor Envio inválido ou sem permissão para cotação.")
        response.raise_for_status()
        data = response.json()
        quotes = []
        for item in data if isinstance(data, list) else []:
            if item.get("error") or item.get("price") is None:
                continue
            quotes.append({"id": item.get("id"), "name": item.get("name"), "company": (item.get("company") or {}).get("name"), "price": item.get("price"), "delivery_time": item.get("delivery_time"), "currency": "BRL"})
        return {"provider": "Melhor Envio", "quotes": quotes, "origin_zip_code": settings.SHIPPING_ORIGIN_ZIP}
    except HTTPException:
        raise
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Falha ao consultar Melhor Envio. Confira token, modo e CEPs.") from exc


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
