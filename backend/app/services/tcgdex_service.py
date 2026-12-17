"""Cliente resiliente da TCGdex. A API é pública, sem chave, e os dados são sugestões."""
import asyncio
import time
from typing import Any
from urllib.parse import quote
import httpx

_CACHE: dict[str, tuple[float, list[dict[str, Any]]]] = {}
_CACHE_TTL = 600
BASE = "https://api.tcgdex.net/v2"

async def _get_json(client: httpx.AsyncClient, url: str, params: dict[str, str] | None = None):
    response = await client.get(url, params=params, headers={"Accept": "application/json", "User-Agent": "CardareTCGShop/2.2"})
    response.raise_for_status()
    return response.json()

async def search_tcgdex_cards(query: str, lang: str = "pt") -> list[dict[str, Any]]:
    term = " ".join(query.strip().split())
    if len(term) < 2:
        return []
    key = f"{lang}:{term.casefold()}"
    now = time.time()
    cached = _CACHE.get(key)
    if cached and now - cached[0] < _CACHE_TTL:
        return cached[1]
    languages = [lang] + [x for x in ("pt", "en") if x != lang]
    results: dict[str, dict[str, Any]] = {}
    timeout = httpx.Timeout(12.0, connect=5.0)
    async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
        for language in languages:
            # TCGdex usa filtros top-level; plain name é contains/like. O segundo formato cobre
            # instâncias que interpretam explicitamente o operador like:.
            for filter_value in (term, f"like:{term}"):
                try:
                    rows = await _get_json(client, f"{BASE}/{language}/cards", {"name": filter_value, "pagination:itemsPerPage": "60"})
                    if isinstance(rows, list):
                        for row in rows:
                            if not isinstance(row, dict) or not row.get("id") or not row.get("name"):
                                continue
                            card_id = str(row["id"])
                            image = str(row.get("image") or "").rstrip("/")
                            results.setdefault(card_id, {
                                "tcgdex_id": card_id, "tcgdex_lang": language,
                                "name": str(row.get("name") or ""),
                                "local_id": str(row.get("localId") or ""),
                                "set_hint": card_id.rsplit("-", 1)[0].upper() if "-" in card_id else "",
                                "rarity": "", "reference_preview": f"{image}/low.webp" if image else "",
                                "image_url": f"{image}/high.webp" if image else "",
                            })
                    if results:
                        break
                except (httpx.HTTPError, ValueError):
                    continue
            if results:
                break
    ordered = list(results.values())[:60]
    _CACHE[key] = (now, ordered)
    return ordered

async def get_tcgdex_card(card_id: str, lang: str = "pt") -> dict[str, Any]:
    safe_id = quote(card_id.strip(), safe="-_%")
    async with httpx.AsyncClient(timeout=httpx.Timeout(12.0, connect=5.0), follow_redirects=True) as client:
        errors = []
        for language in (lang, "en", "pt"):
            try:
                data = await _get_json(client, f"{BASE}/{language}/cards/{safe_id}")
                if isinstance(data, dict) and data.get("id"):
                    return data
            except (httpx.HTTPError, ValueError) as exc:
                errors.append(exc)
        raise httpx.HTTPStatusError("Carta não encontrada na TCGdex", request=httpx.Request("GET", f"{BASE}/{lang}/cards/{safe_id}"), response=httpx.Response(404))
