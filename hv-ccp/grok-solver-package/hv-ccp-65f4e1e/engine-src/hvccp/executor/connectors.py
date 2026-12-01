"""Executor-agent connectors (MOCK). Read-only adapters that map source payloads into
connector observations / plan records with provenance. The payload shapes follow the
vendors' public field naming (OHIP, Oracle Materials Control export, SAP S/4HANA OData
API_PURCHASEORDER_PROCESS_SRV, SAP Business One Service Layer, HV ProcurementQuote /
RfqRequest from the HV prisma schema). They are ASSUMED shapes for the mock: real tenant
payloads must be confirmed during integration. No network calls are made.

Wire JSON is parsed with parse_float=Decimal at the boundary (exact text, no binary
rounding); a Python float reaching the gates is still rejected.
"""
import json
from datetime import date as _date
from decimal import Decimal

from ..canonical import dec_str

TS = "2026-11-20T09:00:00Z"


def parse_wire(text):
    return json.loads(text, parse_float=Decimal)


class Connector:
    system = "BASE"
    adapter_type = "GENERIC_REST"   # HV HotelConnector.adapterType vocabulary
    read_only = True

    def __init__(self, payload_text, hotel_id):
        self.payload = parse_wire(payload_text)
        self.hotel_id = hotel_id
        self.watermark = None

    def fetch(self, since=None):
        raise NotImplementedError


class OhipOccupancy(Connector):
    """OPERA Cloud / OHIP statistics-style payload: {"hotelId", "statistics":[{"stayDate","roomsSold","roomsAvailable","forecast"}]}."""
    system, adapter_type = "OPERA_OHIP", "OPERA"

    def fetch(self, since=None):
        out = []
        for s in self.payload["statistics"]:
            if since and s["stayDate"] <= since:
                continue
            out.append({"kind": "occupancy", "hotel_id": self.hotel_id, "date": s["stayDate"],
                        "occupied_rooms": s.get("roomsSold"), "forecast": bool(s.get("forecast")),
                        "source_system": self.system, "source_record_id": f"{self.payload['hotelId']}:{s['stayDate']}"})
        self.watermark = max([s["stayDate"] for s in self.payload["statistics"]], default=since)
        return out


class MaterialsControlExport(Connector):
    """Materials Control receiving export rows (ArticleNo, ArticleName, Unit, SupplierNo, DeliveryNoteNo, Date, Quantity, Price)."""
    system, adapter_type = "MATERIALS_CONTROL", "FILE_DROP"

    def fetch(self, since=None):
        out = []
        for r in self.payload["rows"]:
            out.append({"kind": "receipt", "hotel_id": self.hotel_id, "doc_key": r.get("PONo") or r.get("DeliveryNoteNo"),
                        "item_text": r.get("ArticleName", ""), "unit": r.get("Unit", ""), "qty": r.get("Quantity"),
                        "unit_price": r.get("Price"), "supplier_ref": r.get("SupplierNo"), "date": r.get("Date"),
                        "source_system": self.system, "source_record_id": f"MC:{r.get('DeliveryNoteNo')}:{r.get('LineNo')}"})
        return out


class S4PurchaseOrders(Connector):
    """S/4HANA OData v2 A_PurchaseOrder with to_PurchaseOrderItem (decimals as strings)."""
    system, adapter_type = "SAP_S4HANA", "GENERIC_REST"

    def fetch(self, since=None):
        out = []
        for po in self.payload["d"]["results"]:
            for it in po["to_PurchaseOrderItem"]["results"]:
                per = Decimal(it.get("NetPriceQuantity") or "1")
                price = Decimal(it["NetPriceAmount"]) / per if it.get("NetPriceAmount") is not None else None
                out.append({"kind": "purchase", "hotel_id": self.hotel_id, "doc_key": po["PurchaseOrder"],
                            "item_text": it.get("PurchaseOrderItemText", ""), "unit": it.get("PurchaseOrderQuantityUnit", ""),
                            "qty": it.get("OrderQuantity"), "unit_price": None if price is None else dec_str(price),
                            "supplier_ref": po.get("Supplier"), "date": po.get("PurchaseOrderDate"),
                            "source_system": self.system, "source_record_id": f"S4:{po['PurchaseOrder']}:{it['PurchaseOrderItem']}"})
        return out


class B1PurchaseOrders(Connector):
    """SAP Business One Service Layer /PurchaseOrders (JSON numbers -> Decimal at the wire)."""
    system, adapter_type = "SAP_B1", "GENERIC_REST"

    def fetch(self, since=None):
        out = []
        for d in self.payload["value"]:
            for ln in d["DocumentLines"]:
                out.append({"kind": "purchase", "hotel_id": self.hotel_id, "doc_key": str(d["DocNum"]),
                            "item_text": ln.get("ItemDescription", ""), "unit": ln.get("UoMCode", ""),
                            "qty": ln.get("Quantity"), "unit_price": ln.get("Price"), "supplier_ref": d.get("CardCode"),
                            "date": d.get("DocDate"), "source_system": self.system,
                            "source_record_id": f"B1:{d['DocEntry']}:{ln['LineNum']}"})
        return out


HV_TERMS = {"NET_60": ("N60", 60), "NET_30": None, "NET_90": None, "DUE_ON_RECEIPT": None, "COD": None, "NET_7": None, "NET_15": None}


class HvQuotes(Connector):
    """HV ProcurementQuote rows (+ RfqRequest) -> plan_v2 `offer` records (profile-conformant).
    HV PaymentTermsCode has NO NET_45: N45 offers require an HV schema extension (flagged);
    the mock accepts an explicit "paymentTerms": "NET_45" extension value. Missing source
    values stay None so the gates quarantine them (nothing is invented here)."""
    system, adapter_type = "HV_PLATFORM", "GENERIC_REST"

    def fetch(self, since=None, horizon=None):
        horizon = horizon or {"start_date": "2026-12-01", "period_days": 7, "periods": 4}
        pd_, T = horizon["period_days"], horizon["periods"]
        start = _date.fromisoformat(horizon["start_date"][:10])
        out, flags = [], []
        rfqs = {r["id"]: r for r in self.payload.get("rfqs", [])}
        for q in self.payload["quotes"]:
            if q.get("status") not in ("SUBMITTED", "SHORTLISTED"):
                continue
            rfq = rfqs.get(q.get("rfqId"), {})
            pt = q.get("paymentTerms") or rfq.get("paymentTerms")
            terms, days = {"NET_45": ("N45", 45), "NET_60": ("N60", 60), "NET_30": ("NET_30", 30),
                           "NET_90": ("NET_90", 90), "DUE_ON_RECEIPT": ("DUE_ON_RECEIPT", 0)}.get(pt, (None, None))
            if pt == "NET_45":
                flags.append(f"{q['id']}: NET_45 is not in HV PaymentTermsCode (schema extension assumed)")
            lt = q.get("leadTimeDays")
            vt = None
            if q.get("validUntil"):
                d = (_date.fromisoformat(q["validUntil"][:10]) - start).days
                vt = max(0, min(T, d // pd_ + 1)) if d >= 0 else 0
            rec = {"record_type": "offer", "offer_id": q["id"], "rfq_id": q.get("rfqId"), "supplier_ref": q["supplierId"],
                   "sku": rfq.get("normalizedItemKey"), "brand": q.get("brand") or "UNBRANDED",
                   "unit_price_egp": _s(q.get("creditPrice") or q.get("unitPrice")), "cash_price_egp": _s(q.get("cashPrice")),
                   "supplier_confirmed_conversion": bool(q.get("supplierConfirmedConversion")),
                   "terms_code": terms, "payment_terms_days": days,
                   "lead_time_periods": None if lt is None else -(-int(lt) // pd_),
                   "min_qty": int(q.get("minQty") or 1), "max_qty_per_period": q.get("quantity"),
                   "valid_from_period": 1, "valid_to_period": vt,
                   "observed_at": q.get("updatedAt", TS)}
            if q.get("deliveryFee") not in (None, "0", 0):
                flags.append(f"{q['id']}: deliveryFee {q['deliveryFee']} EGP mapped via supplier delivery-fee policy, not per-quote")
            out.append(rec)
        return out, flags


def _s(v):
    return None if v is None else dec_str(Decimal(str(v)))


CONNECTORS = {"OPERA_OHIP": OhipOccupancy, "MATERIALS_CONTROL": MaterialsControlExport,
              "SAP_S4HANA": S4PurchaseOrders, "SAP_B1": B1PurchaseOrders, "HV_PLATFORM": HvQuotes}
