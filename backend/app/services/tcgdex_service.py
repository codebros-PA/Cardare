import time
from typing import List, Dict, Any
import httpx

_CACHE: Dict[str, tuple[float, List[Dict[str, Any]]]] = {}
_CACHE_TTL = 600  # 10 minutos


async def search_tcgdex_cards(query: str, lang: str = "pt") -> List[Dict[str, Any]]:
    """
    Consulta auxiliar na TCGdex API (https://api.tcgdex.net/v2/pt/cards) para preencher
    metadados no painel admin. Sem chave de API, com fallback seguro caso offline.
    """
    clean_q = query.strip().lower()
    if len(clean_q) < 2:
        return []

    cache_key = f"{lang}:{clean_q}"
    now = time.time()
    if cache_key in _CACHE and (now - _CACHE[cache_key][0]) < _CACHE_TTL:
        return _CACHE[cache_key][1]

    url = f"https://api.tcgdex.net/v2/{lang}/cards"
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url, params={"name": clean_q})
            if resp.status_code != 200:
                return []
            cards = resp.json()
            if not isinstance(cards, list):
                return []

            results = []
            for item in cards[:12]:
                card_id = item.get("id", "")
                set_code = card_id.split("-")[0].upper() if "-" in card_id else ""
                results.append(
                    {
                        "tcgdex_id": card_id,
                        "name": item.get("name", ""),
                        "local_id": item.get("localId", ""),
                        "set_hint": set_code,
                        "reference_preview": f"{item.get('image', '')}/low.webp" if item.get("image") else "",
                    }
                )
            _CACHE[cache_key] = (now, results)
            return results
    except Exception:
        # Se a API externa estiver indisponível, o cadastro manual continua funcionando normalmente (Seção 11.3)
        return []
