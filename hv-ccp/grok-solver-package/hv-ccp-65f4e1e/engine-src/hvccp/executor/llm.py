"""Pluggable AI adapters for the executor/validator agents.

Box check (22 Nov 2026): no LLM API key or local model endpoint was available, so the
default implementations are deterministic rules + fuzzy matching. An LLM can be plugged
in via HVCCP_LLM_URL (OpenAI-compatible chat endpoint) but its output is only ever a
SUGGESTION: it can propose a SKU match, unit or category, never admit a record, never
set a money value, and never override a hard gate.
"""
import os


class LLMNotConfigured(RuntimeError):
    pass


class LLMAdapter:
    """Stub. Contract: suggest(kind, text, choices) -> {"choice", "confidence_bps", "rationale"}."""
    name = "llm-stub"

    def __init__(self, url=None, model=None):
        self.url = url or os.environ.get("HVCCP_LLM_URL")
        self.model = model or os.environ.get("HVCCP_LLM_MODEL", "unset")

    @property
    def available(self):
        return bool(self.url)

    def suggest(self, kind, text, choices):
        if not self.available:
            raise LLMNotConfigured("no LLM endpoint configured (HVCCP_LLM_URL); rules matcher is used")
        raise NotImplementedError("LLM call intentionally not implemented in this standalone build")
