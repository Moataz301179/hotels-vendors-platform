"""HV Cost Control Plane (CCP) decision engine.

AI agents execute (ingest/clean) and validate; the deterministic solver makes
every decision. Standalone module: it never talks to a live HotelsVendors system.
"""
CCP_VERSION = "1.0.0-rc1"
