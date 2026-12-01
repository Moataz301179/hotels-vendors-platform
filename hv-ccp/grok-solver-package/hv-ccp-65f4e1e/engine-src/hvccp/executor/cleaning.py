"""AI-assisted cleaning (deterministic default implementation).

- Arabic/English item matching: Arabic orthographic normalisation, a bilingual hotel
  lexicon, token + character-trigram similarity against the canonical catalogue.
- Unit conversion to the SKU base unit (kg, l, unit) incl. cases/packs/dozens.
- Categorisation (from the matched SKU; keyword fallback only as a suggestion).
- Duplicate detection across source systems (same business document via MC and SAP).
- Suggested-but-flagged values: a missing price may get a should-cost suggestion, but
  the record is quarantined (G1_SUGGESTED_VALUE_NOT_FACT); a suggestion is never a fact.
Every input row ends either as a clean observation or a quarantine record (parity).
"""
import re
import unicodedata
from decimal import Decimal, InvalidOperation

from ..canonical import dec_str, sha256_hex

AR_DIACRITICS = re.compile("[\u064B-\u0652\u0670\u0640]")
LEXICON = {  # Arabic / Egyptian-Arabic and abbreviations -> English tokens
    "طماطم": "tomato", "قوطه": "tomato", "قوطة": "tomato", "ارز": "rice", "رز": "rice", "مصري": "egyptian",
    "زيت": "oil", "عباد": "sunflower", "الشمس": "sunflower", "بيض": "egg", "صدور": "breast", "دجاج": "chicken", "فراخ": "chicken",
    "فوطه": "towel", "فوطة": "towel", "حمام": "bath", "ملايه": "sheet", "ملاية": "sheet", "سرير": "bed", "صابون": "soap",
    "ضيوف": "guest", "منظف": "detergent", "غساله": "dishwasher", "اطباق": "dishwasher", "لمبه": "bulb", "لمبة": "bulb", "ليد": "led",
    "كارت": "card", "مفتاح": "key", "كوب": "glass", "زجاج": "glass",
    "tomatoes": "tomato", "toms": "tomato", "eggs": "egg", "towels": "towel", "sheets": "sheet", "chkn": "chicken",
    "brst": "breast", "det": "detergent", "dw": "dishwasher", "tumbler": "glass", "bulbs": "bulb", "rfid": "card",
}
STOP = {"طازه", "طازج", "of", "x", "pcs", "pc", "kg", "g", "l", "ml", "box", "case", "fresh", "grade", "a", "the", "كرتونه", "كرتونة", "علبه", "كيلو", "جم", "لتر"}

UNIT_ALIASES = {
    "kg": ("kg", 1), "kgs": ("kg", 1), "kilo": ("kg", 1), "كيلو": ("kg", 1), "كجم": ("kg", 1), "كج": ("kg", 1),
    "g": ("kg", Decimal("0.001")), "gr": ("kg", Decimal("0.001")), "جم": ("kg", Decimal("0.001")),
    "l": ("l", 1), "lt": ("l", 1), "ltr": ("l", 1), "لتر": ("l", 1), "ml": ("l", Decimal("0.001")), "مل": ("l", Decimal("0.001")),
    "ea": ("unit", 1), "pc": ("unit", 1), "pcs": ("unit", 1), "unit": ("unit", 1), "قطعه": ("unit", 1), "قطعة": ("unit", 1),
    "st": ("unit", 1), "dz": ("unit", 12), "doz": ("unit", 12), "دسته": ("unit", 12), "دستة": ("unit", 12),
}
CASE_RE = re.compile(r"^(?:cs|case|ctn|carton|pack|pk|كرتونه|كرتونة|علبه|علبة)\s*(?:of|x)?\s*(\d+)\s*([a-z\u0600-\u06FF]*)$")


def norm_ar(s):
    s = unicodedata.normalize("NFKC", s)
    s = AR_DIACRITICS.sub("", s)
    s = re.sub("[إأآا]", "ا", s).replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return s


def tokens(s):
    s = norm_ar(s.lower())
    s = re.sub(r"[0-9]+(?:\.[0-9]+)?\s*(?:gsm|w|g|kg|ml|l)\b", " ", s)
    out = []
    for t in re.findall(r"[a-z]+|[\u0600-\u06FF]+", s):
        t = LEXICON.get(t, LEXICON.get(norm_ar(t), t))
        for part in t.split():
            if part not in STOP and len(part) > 1:
                out.append(part.rstrip("s") if len(part) > 3 and part.isascii() else part)
    return out


def _tri(s):
    s = f"  {s} "
    return {s[i:i + 3] for i in range(len(s) - 2)}


def similarity_bps(a_tokens, b_tokens):
    """Integer similarity in bps: 60% token Jaccard + 40% trigram Jaccard (deterministic)."""
    A, B = set(a_tokens), set(b_tokens)
    if not A or not B:
        return 0
    tj = len(A & B) * 10_000 // len(A | B)
    ta, tb = _tri(" ".join(sorted(A))), _tri(" ".join(sorted(B)))
    cj = len(ta & tb) * 10_000 // len(ta | tb)
    return (6 * tj + 4 * cj) // 10


class RulesMatcher:
    name = "rules-fuzzy-1.0.0"
    ACCEPT_BPS = 7000   # PLACEHOLDER thresholds
    SUGGEST_BPS = 4500

    def __init__(self, catalog):
        self.catalog = catalog  # [{sku, category, base_unit, name_en, name_ar}]
        self.idx = [(c, tokens(c["name_en"] + " " + c.get("name_ar", ""))) for c in catalog]

    def match(self, text):
        tk = tokens(text)
        scored = sorted(((similarity_bps(tk, ct), c["sku"]) for c, ct in self.idx), key=lambda x: (-x[0], x[1]))
        best = scored[0] if scored else (0, None)
        second = scored[1][0] if len(scored) > 1 else 0
        if best[0] >= self.ACCEPT_BPS and best[0] - second >= 1000:
            return {"status": "MATCHED", "sku": best[1], "confidence_bps": best[0]}
        if best[0] >= self.SUGGEST_BPS:
            return {"status": "SUGGESTED", "sku": best[1], "confidence_bps": best[0]}
        return {"status": "UNMAPPED", "sku": None, "confidence_bps": best[0]}


def parse_unit(u):
    """-> (base_unit, factor) or None. 'CS12 KG' = 12 kg; 'كرتونة 12' = 12 units."""
    s = norm_ar(str(u).strip().lower()).replace("-", " ").replace("/", " ")
    s = re.sub(r"\s+", " ", s)
    if s in UNIT_ALIASES:
        return UNIT_ALIASES[s]
    m = CASE_RE.match(s.replace(" x ", "x").replace("x", " ").strip()) or CASE_RE.match(s)
    if m:
        n = int(m.group(1))
        inner = UNIT_ALIASES.get(m.group(2) or "unit", ("unit", 1)) if m.group(2) else ("unit", 1)
        return inner[0], Decimal(inner[1]) * n
    m = re.match(r"^(\d+(?:\.\d+)?)\s*([a-z\u0600-\u06FF]+)$", s)
    if m and m.group(2) in UNIT_ALIASES:
        b, f = UNIT_ALIASES[m.group(2)]
        return b, Decimal(m.group(1)) * Decimal(f)
    return None


def to_decimal(v):
    """Connector boundary: wire values must already be exact (str/int/Decimal). Floats rejected."""
    if isinstance(v, bool) or v is None or isinstance(v, float):
        return None
    try:
        d = Decimal(str(v).strip().replace(",", ""))
    except InvalidOperation:
        return None
    return d if d.is_finite() else None


def clean(rows, catalog, suggest_price=None):
    """rows: connector observations {source_system, source_record_id, doc_key, item_text, unit, qty, unit_price,
    supplier_ref, date, hotel_id}. Returns (clean, quarantine, stats)."""
    matcher = RulesMatcher(catalog)
    cat = {c["sku"]: c for c in catalog}
    clean_rows, quarantine = [], []
    seen_docs = {}

    def q(r, code, field, detail, extra=None):
        quarantine.append({"reason_code": code, "field": field, "detail": detail, "source_system": r.get("source_system"),
                           "source_record_id": r.get("source_record_id"), "record_hash": sha256_hex(_safe(r)), **(extra or {})})

    for r in sorted(rows, key=lambda r: sha256_hex(_safe(r))):
        m = matcher.match(r.get("item_text") or "")
        if m["status"] != "MATCHED":
            q(r, "G1_UNMAPPED_SKU", "item_text", f"{m['status']} best={m['sku']} conf={m['confidence_bps']}bps",
              {"suggestion": {"sku": m["sku"], "confidence_bps": m["confidence_bps"], "by": matcher.name}} if m["sku"] else None)
            continue
        sku = cat[m["sku"]]
        pu = parse_unit(r.get("unit", ""))
        if pu is None or pu[0] != sku["base_unit"]:
            q(r, "G2_UNIT_MISMATCH", "unit", f"{r.get('unit')!r} -> {pu} vs base {sku['base_unit']}")
            continue
        qty = to_decimal(r.get("qty"))
        if qty is None or qty <= 0:
            q(r, "G1_NULL_REQUIRED" if r.get("qty") is None else "G2_BAD_DECIMAL", "qty", repr(r.get("qty")))
            continue
        price = to_decimal(r.get("unit_price"))
        if price is None:
            extra = None
            if suggest_price is not None and r.get("unit_price") is None:
                sp = suggest_price(sku["sku"])
                if sp is not None:
                    extra = {"suggestion": {"unit_price_base_egp": sp, "by": "should-cost", "status": "SUGGESTED_NOT_FACT"}}
            q(r, "G1_SUGGESTED_VALUE_NOT_FACT" if extra else ("G1_NULL_REQUIRED" if r.get("unit_price") is None else "G2_FLOAT_NOT_ALLOWED"),
              "unit_price", repr(r.get("unit_price")), extra)
            continue
        base_qty = qty * pu[1]
        unit_base_price = (price / pu[1]).quantize(Decimal("0.01"))
        doc = (r.get("hotel_id"), r.get("doc_key"), sku["sku"], dec_str(base_qty), dec_str(unit_base_price))
        if r.get("doc_key") and doc in seen_docs:
            q(r, "G3_CROSS_SOURCE_DUPLICATE", "doc_key", f"also seen in {seen_docs[doc]}")
            continue
        seen_docs[doc] = r.get("source_system")
        clean_rows.append({"hotel_id": r.get("hotel_id"), "sku": sku["sku"], "category": sku["category"],
                           "qty_base": dec_str(base_qty), "unit_price_base_egp": dec_str(unit_base_price),
                           "supplier_ref": r.get("supplier_ref"), "date": r.get("date"), "source_system": r.get("source_system"),
                           "source_record_id": r.get("source_record_id"), "match_confidence_bps": m["confidence_bps"],
                           "matcher": matcher.name})
    if len(clean_rows) + len(quarantine) != len(rows):
        raise AssertionError("cleaning count parity violated")
    stats = {"input": len(rows), "clean": len(clean_rows), "quarantined": len(quarantine)}
    return clean_rows, quarantine, stats


def _safe(r):
    from ..gates import _safe_raw
    return _safe_raw({k: (str(v) if isinstance(v, Decimal) else v) for k, v in r.items()})
