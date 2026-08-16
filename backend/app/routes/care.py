import asyncio, re
from fastapi import APIRouter, Depends, Query, HTTPException
from app.core.security import current_user
from app.models import User
import httpx

router=APIRouter(prefix="/care",tags=["care"])

# Multiple search terms per specialty, tried in order and merged, so a
# narrow specialty (like dietitian) has a real chance of finding a direct
# match before we ever fall back to "just show hospitals nearby."
SPECIALTY_TERMS = {
    "general": ["doctor clinic", "general physician", "family medicine clinic"],
    "nutrition": ["dietitian", "nutritionist", "diet clinic", "weight management clinic"],
    "hospital": ["multispeciality hospital", "general hospital", "medical centre"],
}

# Keywords that mean "not what this app should ever surface" — these apply
# regardless of specialty, since none of the dropdown options are dental,
# cosmetic, veterinary, etc.
NAME_EXCLUDE_KEYWORDS = [
    "dental", "dentist", "dentistry", "skin", "hair", "cosmetic", "aesthetic",
    "beauty", "spa", "salon", "tattoo", "veterinary", "pet clinic",
    "pharmacy", "optical", "optician", "eyewear",
]
TYPE_EXCLUDE = {"dentist", "dentistry", "veterinary", "pharmacy", "optician", "beauty"}

_cache: dict[str, list] = {}
_last_call = 0.0
_lock = asyncio.Lock()

async def _get(client, params, limit=15):
    global _last_call
    async with _lock:
        wait = 1.1 - (asyncio.get_event_loop().time() - _last_call)
        if wait > 0:
            await asyncio.sleep(wait)
        try:
            r = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={**params, "format": "jsonv2", "addressdetails": 1, "limit": limit},
            )
            _last_call = asyncio.get_event_loop().time()
            r.raise_for_status()
            return r.json()
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code == 429:
                raise HTTPException(503, "The location service is busy right now (rate limited). Please wait a few seconds and try again.")
            raise HTTPException(502, "The location service returned an error. Please try again shortly.")
        except httpx.RequestError:
            raise HTTPException(502, "Could not reach the location service. Check your internet connection and try again.")

def _clean(data):
    out = []
    for x in data:
        name = str(x.get("display_name", "")).lower()
        if str(x.get("type", "")).lower() in TYPE_EXCLUDE:
            continue
        if any(bad in name.split(",")[0] for bad in NAME_EXCLUDE_KEYWORDS):
            continue
        out.append(x)
    return out

def _dedupe(rows):
    seen, out = set(), []
    for r in rows:
        key = r.get("display_name")
        if key and key not in seen:
            seen.add(key)
            out.append(r)
    return out

@router.get("/search")
async def search_care(
    location: str = Query(..., min_length=2),
    specialty: str = Query("general"),
    care_type: str | None = Query(None),
    user: User = Depends(current_user),
):
    chosen = care_type or specialty
    terms = SPECIALTY_TERMS.get(chosen, ["doctor clinic"])
    loc = location.strip()
    is_pincode = bool(re.fullmatch(r"\d{5,6}", loc))

    headers = {"User-Agent": "GeneticHealthGuardian/1.0 educational project"}
    note_extra = ""

    async with httpx.AsyncClient(timeout=8, headers=headers) as client:
        # Step 1: resolve the typed location — PIN code OR plain area/city
        # name — to a single anchor point. Geocoding first (instead of
        # stuffing the location into the free-text search term) is what
        # keeps results tied to one neighbourhood instead of scattering
        # across an entire city.
        cache_key_geo = f"geo|{loc}"
        if cache_key_geo in _cache:
            geo = _cache[cache_key_geo]
        else:
            if is_pincode:
                geo = await _get(client, {"postalcode": loc, "country": "India"}, limit=1)
            else:
                geo = await _get(client, {"q": loc, "countrycodes": "in"}, limit=1)
            _cache[cache_key_geo] = geo

        if not geo:
            return {
                "location": location, "specialty": chosen, "results": [],
                "note": "This location could not be found. Try a nearby city, town, or PIN code instead.",
            }

        lat, lon = float(geo[0]["lat"]), float(geo[0]["lon"])
        # A plain city name (e.g. "Chennai") resolves to the city centre and
        # needs a wider box than a specific PIN code/small locality to find
        # anything at all, but we still start reasonably tight and widen
        # only if needed — never unbounded.
        start_box = 0.35 if not is_pincode and len(loc.split()) <= 1 else 0.15

        cache_key = f"{chosen}|{loc}"
        if cache_key in _cache:
            data = _cache[cache_key]
        else:
            data = []
            for box in (start_box, start_box * 2, start_box * 4):
                viewbox = f"{lon-box},{lat+box},{lon+box},{lat-box}"
                collected = []
                for term in terms:
                    fetched = await _get(client, {"q": term, "viewbox": viewbox, "bounded": 1}, limit=15)
                    collected = _dedupe(collected + _clean(fetched))
                    if len(collected) >= 6:
                        break
                data = collected
                if len(data) >= 3:
                    break
            if not data:
                box = start_box * 4
                viewbox = f"{lon-box},{lat+box},{lon+box},{lat-box}"
                fetched = await _get(client, {"q": "hospital", "viewbox": viewbox, "bounded": 1}, limit=15)
                data = _dedupe(_clean(fetched))
                if data:
                    note_extra = " Showing general hospitals nearby since no direct match was found for this specific care type in the area."
            _cache[cache_key] = data

        if not is_pincode and len(loc.split()) <= 2 and not any(c.isdigit() for c in loc):
            note_extra += " Tip: if this area name exists in more than one city (e.g. 'Anna Nagar'), add the city too — e.g. 'Anna Nagar, Chennai' — for accurate results."

    results = []
    for x in data:
        results.append({
            "name": x.get("display_name", "").split(",")[0],
            "address": x.get("display_name", ""),
            "lat": x.get("lat"),
            "lon": x.get("lon"),
            "map_url": f"https://www.openstreetmap.org/?mlat={x.get('lat')}&mlon={x.get('lon')}#map=18/{x.get('lat')}/{x.get('lon')}",
            "source": "OpenStreetMap",
        })
    return {
        "location": location,
        "specialty": chosen,
        "results": results,
        "note": "Location results come from OpenStreetMap. This app does not independently verify clinician credentials; use an official medical registry for credential verification." + note_extra,
    }