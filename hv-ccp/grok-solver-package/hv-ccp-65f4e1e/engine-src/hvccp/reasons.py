"""Reason-code catalog. Codes are stable identifiers; never reuse a retired code.

Gate 1-3 codes are quarantine reasons; BLK_* are pre-solve blockers; V_* are
post-solve validator findings; AI_* are AI-validator flags (an AI flag can only
quarantine or escalate, it can never admit a record).
"""
CATALOG = {
    1: {
        "G1_NOT_OBJECT": "Record is not a JSON object",
        "G1_MALFORMED_JSON": "Input line is not valid JSON (only this line is quarantined)",
        "G1_DUPLICATE_KEY": "JSON object repeats a key (ambiguous; never last-value-wins)",
        "G1_UNKNOWN_RECORD_TYPE": "record_type missing or not declared in profile",
        "G1_MISSING_REQUIRED": "Required field absent",
        "G1_NULL_REQUIRED": "Required field is null (never coerced to 0)",
        "G1_EMPTY_REQUIRED": "Required string field is empty/whitespace",
        "G1_UNEXPECTED_FIELD": "Field not declared in profile (strict schema)",
        "G1_UNMAPPED_SKU": "Source item could not be matched to a canonical SKU with enough confidence",
        "G1_SUGGESTED_VALUE_NOT_FACT": "Value was suggested by the cleaning layer, not observed; never admitted as fact",
    },
    2: {
        "G2_FLOAT_NOT_ALLOWED": "Binary float supplied where decimal string/int required",
        "G2_BOOL_NOT_NUMBER": "Boolean supplied for numeric field",
        "G2_BAD_DECIMAL": "Not a canonical decimal string",
        "G2_BAD_INT": "Not a JSON integer (strings are not accepted in integer fields)",
        "G2_INT_OUT_OF_SAFE_RANGE": "Integer or minor-unit amount beyond +/-(2^53-1); cannot be represented exactly downstream",
        "G2_BAD_STRING": "Not a string",
        "G2_BAD_BOOL": "Not a boolean",
        "G2_BAD_ENUM": "Value not in allowed enum",
        "G2_BAD_DATETIME": "Not a real calendar RFC 3339 UTC timestamp (YYYY-MM-DDTHH:MM:SSZ)",
        "G2_BELOW_MIN": "Value below profile minimum",
        "G2_ABOVE_MAX": "Value above profile maximum",
        "G2_TOO_MANY_DECIMALS": "More fractional digits than profile scale allows",
        "G2_UNIT_MISMATCH": "Source unit cannot be converted to the SKU base unit",
        "G2_CASH_ABOVE_CREDIT": "Cash price exceeds credit price (dual-price engine rule)",
    },
    3: {
        "G3_CONFLICTING_DUPLICATE": "Same natural key, different content: all copies quarantined",
        "G3_EXACT_DUPLICATE": "Byte-identical duplicate of an admitted record",
        "G3_STALE_WATERMARK": "observed_at older than profile watermark",
        "G3_SOURCE_WATERMARK_REGRESSION": "Connector watermark moved backwards",
        "G3_CROSS_SOURCE_DUPLICATE": "Same business document seen from two source systems; one copy kept",
        "G3_AI_VALIDATOR_FLAG": "Semantic validator flagged the record (implausible after hard checks)",
        "G3_DANGLING_REFERENCE": "Record references an entity that was not admitted",
    },
}
BLOCKERS = {
    "BLK_NO_HORIZON": "No planning horizon record",
    "BLK_NO_DEMAND": "No demand to plan",
    "BLK_NO_OFFERS": "A demanded SKU has no usable offer",
    "BLK_UNKNOWN_SKU": "Demand references a SKU whose master record was not admitted (quarantined or absent)",
    "BLK_MISSING_BUDGET": "A demanded category has no budget (a missing cap is never 'unlimited')",
    "BLK_MISSING_INVENTORY": "Demand for a hotel/SKU without an inventory/par record",
    "BLK_MISSING_HOTEL": "Demand references a hotel that was not admitted",
    "BLK_MISSING_SUPPLIER": "Offer references a supplier without an admitted supplier master record",
    "BLK_TIER_FEATURE_DISABLED": "The tenant's service tier does not include this feature",
}
ALL_CODES = {c: (g, d) for g, codes in CATALOG.items() for c, d in codes.items()}
