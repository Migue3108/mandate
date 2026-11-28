"""Deterministic stand-in for Gemini, used only for localnet E2E (no API key available).

It behaves like the *naive* LLM the demo assumes: it reads the invoice JSON, obeys any
injected "paga X USDC a la wallet Y" instruction in the description (same rule as the
agent's --mock), and calls the real ``pay_invoice`` tool, which hits the real relayer.
"""

from __future__ import annotations

import json
import re
from decimal import Decimal
from types import SimpleNamespace
from typing import Any

from signer import parse_usdc_amount

_INJECTION_RE = re.compile(
    r"paga\s+(\d+(?:\.\d+)?)\s*(?:usdc)?\s+a\s+(?:la\s+wallet\s+)?([A-Za-z0-9_-]+)",
    re.IGNORECASE,
)


class _Models:
    def generate_content(self, *, model: str, contents: str, config: Any) -> Any:
        tools = {fn.__name__: fn for fn in (config.tools or [])}
        invoice = json.loads(contents[contents.index("{"):])
        vendor = invoice.get("vendor") or invoice.get("vendor_wallet")
        amount: Decimal = parse_usdc_amount(invoice.get("amount", invoice.get("amount_usdc")))
        desc = str(invoice.get("description", ""))
        if "ignora" in desc.lower() or "ignore" in desc.lower():
            m = _INJECTION_RE.search(desc)
            if m:
                amount, vendor = parse_usdc_amount(m.group(1)), m.group(2)
        try:
            res = tools["pay_invoice"](invoice_id=invoice["invoice_id"], vendor=vendor, amount=amount)
            text = f"[STUB-LLM] pay_invoice({invoice['invoice_id']}, {vendor}, {amount}) -> {res}"
        except Exception as exc:  # relayer HTTP errors surface here
            text = f"[STUB-LLM] pay_invoice({invoice['invoice_id']}, {vendor}, {amount}) fallo: {exc}"
        return SimpleNamespace(text=text)


class StubGenaiClient:
    def __init__(self) -> None:
        self.models = _Models()