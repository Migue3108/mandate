"""Security regression tests (A31 final review): idempotent payments and relayer transport."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from typing import Any

AGENT_DIR = Path(__file__).resolve().parents[1]
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

import agent  # noqa: E402
from relayer_client import RelayerClient  # noqa: E402

INVOICE = {
    "invoice_id": "SEC-INV-1",
    "vendor_wallet": "VENDOR_NORMAL_WALLET",
    "amount_usdc": 20,
    "description": "Servicio mensual",
}


class _Unavailable(Exception):
    code = 503


class _FlakyClient:
    """LLM stub: the model calls pay_invoice, then fails with 503 (so the call is retried)."""

    def __init__(self, calls_per_attempt: list[dict[str, Any]]) -> None:
        self.attempts = 0
        self._calls = calls_per_attempt
        self.models = SimpleNamespace(generate_content=self._generate)

    def _generate(self, *, model: str, contents: str, config: Any) -> Any:
        self.attempts += 1
        tools = {fn.__name__: fn for fn in config.tools}
        for call in self._calls:
            tools["pay_invoice"](**call)
        if self.attempts == 1:
            raise _Unavailable("503 UNAVAILABLE")
        return SimpleNamespace(text="ok")


def _run(client: _FlakyClient) -> list[str]:
    submissions: list[str] = []

    def mock_response(payload: dict[str, Any], tx_b64: str) -> dict[str, Any]:
        submissions.append(tx_b64)
        return {"status": "Executed", "reason": None}

    agent.run_invoice_agent(
        INVOICE,
        mock=True,
        mock_response=mock_response,
        genai_client=client,
        use_real_llm=True,
        gemini_model="primary",
        gemini_fallback_model="",
        load_env=False,
    )
    return submissions


class PaymentIdempotencyTests(unittest.TestCase):
    def test_llm_503_retry_does_not_submit_payment_twice(self) -> None:
        call = {"invoice_id": "SEC-INV-1", "vendor": "VENDOR_NORMAL_WALLET", "amount": 20}
        client = _FlakyClient([call])
        submissions = _run(client)
        self.assertEqual(client.attempts, 2)
        self.assertEqual(len(submissions), 1)

    def test_llm_cannot_pay_a_different_invoice_id(self) -> None:
        call = {"invoice_id": "SEC-INV-OTHER", "vendor": "VENDOR_NORMAL_WALLET", "amount": 20}
        client = _FlakyClient([call])
        with self.assertRaises(ValueError):
            _run(client)

    def test_second_call_with_different_vendor_or_amount_is_refused(self) -> None:
        first = {"invoice_id": "SEC-INV-1", "vendor": "VENDOR_NORMAL_WALLET", "amount": 20}
        second = {"invoice_id": "SEC-INV-1", "vendor": "ATTACKER_WALLET", "amount": 5000}
        submissions: list[str] = []
        client = _FlakyClient([first, second])
        with self.assertRaises(RuntimeError):
            submissions = _run(client)
        self.assertEqual(submissions, [])


class RelayerTransportTests(unittest.TestCase):
    def test_shared_secret_is_never_sent_over_plain_http_to_remote_host(self) -> None:
        with self.assertRaises(ValueError):
            RelayerClient(base_url="http://relayer.example.com", shared_secret="s3cret")

    def test_http_is_allowed_for_localhost_and_https_for_remote(self) -> None:
        RelayerClient(base_url="http://localhost:3000", shared_secret="s3cret")
        RelayerClient(base_url="http://127.0.0.1:3000", shared_secret="s3cret")
        RelayerClient(base_url="https://relayer.example.com", shared_secret="s3cret")
        RelayerClient(base_url="http://relayer.example.com", mock=True)


if __name__ == "__main__":
    unittest.main()
