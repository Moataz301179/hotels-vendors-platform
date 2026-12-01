# Stage 1 (v3) OPEN list
All items below are unproven or undecided. Nothing here was verified against a live system.

1. INVOLIV as default allowlist entry: OPEN until Mozi and legal confirm. Source: Mozi's own entry (no document).
2. NET_60 treated as restricted: OPEN-PROPOSED. Only NET_45 was decided.
3. ETA gate: eta_validation_status == "VALID" (v2 checked "ACCEPTED"), and the 24h verification window: OPEN-PROPOSED, to confirm against ETA docs.
4. EtaAdapter and verify_with_adapter are an interface only, tested with a mock. NOT verified against ETA (needs credentials). Endpoint reference https://sdk.invoicing.eta.gov.eg (GET /api/v1.0/documents/{documentUUID}/details); response field names not fetched, OPEN.
5. Grok thresholds (90% net coverage, 3% quality lift) are unsourced targets. Stress script only measures and reports them. OPEN.
6. Stress data is synthetic (calibrated_gen extended to 520 SKUs). Results say nothing about real hotels or suppliers.
7. Why an autouse conftest fixture (importing hvccp.finance) changed solver hashes in test_core is UNVERIFIED. The fixture is now opt-in (funder_fnd1) and solver code is untouched.
8. Allowlist changes are logged in memory (ALLOWLIST_LOG) and to a log file only if log_path is passed; persistence/storage location for production is OPEN.
