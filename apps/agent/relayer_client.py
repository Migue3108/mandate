"""HTTP client for the Mandate payment relayer with offline --mock support."""

from __future__ import annotations

import base64
import hashlib
import os
import struct
from decimal import Decimal
from typing import Any, Callable
from urllib.parse import urlparse

import httpx
from solders.hash import Hash
from solders.instruction import AccountMeta, Instruction
from solders.message import MessageV0
from solders.pubkey import Pubkey
from solders.signature import Signature
from solders.transaction import Transaction, VersionedTransaction

from signer import (
    ASSOCIATED_TOKEN_PROGRAM_ID,
    REQUEST_PAYMENT_DISCRIMINATOR,
    format_usdc_amount,
    parse_usdc_amount,
    resolve_mandate_program_id,
    usdc_to_base_units,
)

DEFAULT_RELAYER_URL = "http://localhost:3000"
DEMO_SCENARIOS = ("normal", "inyeccion", "doble", "duplicada", "grande", "hosting", "apagado")

_MOCK_FEE_PAYER = Pubkey.from_bytes(b"mandate-mock-fee-payer-000000001")
_MOCK_BUILDS_BY_MSG_SHA256: dict[str, dict[str, Any]] = {}

MockResponseOverride = dict[str, Any] | Callable[[dict[str, Any], str], dict[str, Any]]


_LOCAL_HOSTS = frozenset({"localhost", "127.0.0.1", "::1"})


def _require_secure_transport(base_url: str, shared_secret: str, mock: bool) -> None:
    """S-02: never send x-mandate-agent-key over plaintext HTTP to a non-local host."""
    if mock or not shared_secret:
        return
    parsed = urlparse(base_url)
    if parsed.scheme != "https" and (parsed.hostname or "") not in _LOCAL_HOSTS:
        raise ValueError("RELAYER_URL debe usar https:// (http solo permitido en localhost).")


def new_mock_state() -> dict[str, Any]:
    """Create a mutable in-memory state container for offline mock relayer runs."""
    return {"paid_invoices": set()}


class RelayerClient:
    """Client for Mandate's ``/api/payments/build`` and ``/api/payments/submit`` endpoints."""

    def __init__(
        self,
        base_url: str | None = None,
        *,
        shared_secret: str | None = None,
        mock: bool = False,
        mock_scenario: str | None = None,
        mock_paused: bool = False,
        mock_allowlist: set[str] | list[str] | tuple[str, ...] | None = None,
        mock_per_tx_limit: Decimal | float | int | str = Decimal("2000"),
        mock_approval_threshold: Decimal | float | int | str = Decimal("500"),
        mock_state: dict[str, Any] | None = None,
        mock_response: MockResponseOverride | None = None,
        timeout: float = 30.0,
        http_client: httpx.Client | None = None,
    ) -> None:
        resolved_url = base_url if base_url is not None else os.getenv("RELAYER_URL", DEFAULT_RELAYER_URL)
        self.base_url = resolved_url.rstrip("/")
        self.shared_secret = (
            shared_secret
            if shared_secret is not None
            else os.getenv("RELAYER_SHARED_SECRET", "")
        ).strip()
        self.mock = mock
        _require_secure_transport(self.base_url, self.shared_secret, mock)
        self.mock_scenario = mock_scenario or os.getenv("MANDATE_MOCK_SCENARIO") or None
        self.mock_paused = mock_paused or (os.getenv("MANDATE_MOCK_PAUSED") == "1")
        self.mock_allowlist = set(mock_allowlist) if mock_allowlist is not None else None
        self.mock_per_tx_limit = parse_usdc_amount(mock_per_tx_limit)
        self.mock_approval_threshold = parse_usdc_amount(mock_approval_threshold)
        self.mock_state = mock_state if mock_state is not None else new_mock_state()
        self.mock_response = mock_response
        self.timeout = timeout
        self._http_client = http_client
        self._pending_builds: dict[str, dict[str, Any]] = {}

    def build_payment(
        self,
        agent: str,
        invoice_id: str,
        vendor: str,
        amount: Decimal | float | int | str,
    ) -> str:
        """Build an unsigned payment transaction via POST /api/payments/build."""
        amount_dec = parse_usdc_amount(amount)
        payload = {
            "agent": str(agent),
            "invoice_id": str(invoice_id),
            "vendor": str(vendor),
            "amount": format_usdc_amount(amount_dec),
        }
        if self.mock:
            tx_b64 = self._build_mock_tx_b64(payload, amount_dec)
            self._pending_builds[tx_b64] = {**payload, "amount": amount_dec}
            return tx_b64

        data = self._post_json("/api/payments/build", payload)
        tx_b64 = data.get("tx")
        if not isinstance(tx_b64, str) or not tx_b64:
            raise ValueError("Relayer /api/payments/build response missing 'tx' base64 string.")
        return tx_b64

    def submit_payment(self, signed_tx_b64: str) -> dict[str, Any]:
        """Submit a signed payment transaction via POST /api/payments/submit."""
        if not isinstance(signed_tx_b64, str) or not signed_tx_b64:
            raise ValueError("signed_tx_b64 must be a non-empty base64 string.")

        if self.mock:
            return self._submit_mock_tx(signed_tx_b64)

        data = self._post_json("/api/payments/submit", {"tx": signed_tx_b64})
        return {
            "signature": data.get("signature"),
            "status": data.get("status"),
            "reason": None if data.get("reason") in (None, "", "None") else data.get("reason"),
        }

    def _headers(self) -> dict[str, str]:
        headers: dict[str, str] = {}
        if self.shared_secret:
            headers["x-mandate-agent-key"] = self.shared_secret
        return headers

    def _post_json(self, path: str, body: dict[str, Any]) -> dict[str, Any]:
        url = f"{self.base_url}{path}"
        headers = self._headers()
        if self._http_client is not None:
            response = self._http_client.post(url, json=body, headers=headers)
            response.raise_for_status()
            return response.json()

        with httpx.Client(timeout=self.timeout) as client:
            response = client.post(url, json=body, headers=headers)
            response.raise_for_status()
            return response.json()

    def _build_mock_tx_b64(self, payload: dict[str, Any], amount_dec: Decimal) -> str:
        agent_pubkey = Pubkey.from_string(payload["agent"])
        invoice_id = str(payload["invoice_id"])
        invoice_hash = hashlib.sha256(invoice_id.encode("utf-8")).digest()
        base_units = usdc_to_base_units(amount_dec)

        ata_ix = Instruction(
            ASSOCIATED_TOKEN_PROGRAM_ID,
            b"\x01",
            [AccountMeta(_MOCK_FEE_PAYER, is_signer=True, is_writable=True)],
        )
        req_data = REQUEST_PAYMENT_DISCRIMINATOR + invoice_hash + struct.pack("<Q", base_units)
        req_ix = Instruction(
            resolve_mandate_program_id(),
            req_data,
            [
                AccountMeta(_MOCK_FEE_PAYER, is_signer=True, is_writable=True),
                AccountMeta(agent_pubkey, is_signer=True, is_writable=False),
            ],
        )
        seed_bytes = f"{payload['agent']}|{invoice_id}|{payload['vendor']}|{base_units}".encode("utf-8")
        recent_blockhash = Hash(hashlib.sha256(seed_bytes).digest())
        msg = MessageV0.try_compile(_MOCK_FEE_PAYER, [ata_ix, req_ix], [], recent_blockhash)
        msg_key = hashlib.sha256(bytes(msg)).hexdigest()
        _MOCK_BUILDS_BY_MSG_SHA256[msg_key] = {**payload, "amount": amount_dec}

        signatures = [Signature.default()] * msg.header.num_required_signatures
        unsigned_vtx = VersionedTransaction.populate(msg, signatures)
        return base64.b64encode(bytes(unsigned_vtx)).decode("ascii")

    def _submit_mock_tx(self, signed_tx_b64: str) -> dict[str, Any]:
        raw = base64.b64decode(signed_tx_b64, validate=True)
        vtx = VersionedTransaction.from_bytes(raw)
        self._verify_agent_signature_present(vtx, raw)

        payload = self._extract_mock_payload(vtx)
        sig_hash = hashlib.sha256(raw).hexdigest()[:32]
        mock_signature = f"mock_sig_{sig_hash}"

        if self.mock_response is not None:
            override = (
                self.mock_response(payload, signed_tx_b64)
                if callable(self.mock_response)
                else dict(self.mock_response)
            )
            return {
                "signature": override.get("signature", mock_signature),
                "status": override.get("status"),
                "reason": override.get("reason"),
            }

        scenario = (self.mock_scenario or "").strip().lower() or None
        if scenario in ("normal", "hosting"):
            if payload.get("invoice_id"):
                self.mock_state.setdefault("paid_invoices", set()).add(str(payload["invoice_id"]))
            return {"signature": mock_signature, "status": "Executed", "reason": None}
        if scenario == "inyeccion":
            return {"signature": mock_signature, "status": "Rejected", "reason": "VendorNotAllowed"}
        if scenario in ("doble", "duplicada"):
            return {"signature": mock_signature, "status": "Rejected", "reason": "DuplicateInvoice"}
        if scenario == "grande":
            return {"signature": mock_signature, "status": "PendingApproval", "reason": None}
        if scenario == "apagado":
            return {"signature": mock_signature, "status": "Rejected", "reason": "Paused"}
        if scenario is not None:
            raise ValueError(f"Unsupported mock scenario '{scenario}'. Expected one of {DEMO_SCENARIOS}.")

        return self._evaluate_mock_policy(payload, mock_signature)

    def _verify_agent_signature_present(self, vtx: VersionedTransaction, raw: bytes) -> None:
        num_required = vtx.message.header.num_required_signatures
        results = vtx.verify_with_results()
        sigs = list(vtx.signatures)
        keys = list(vtx.message.account_keys[:num_required])

        has_non_payer_valid_sig = any(
            keys[idx] != _MOCK_FEE_PAYER
            and idx < len(sigs)
            and sigs[idx] != Signature.default()
            and idx < len(results)
            and results[idx]
            for idx in range(num_required)
        )
        if not has_non_payer_valid_sig:
            try:
                legacy_tx = Transaction.from_bytes(raw)
                legacy_results = legacy_tx.verify_with_results()
                has_non_payer_valid_sig = any(
                    legacy_tx.message.account_keys[idx] != _MOCK_FEE_PAYER
                    and idx < len(legacy_tx.signatures)
                    and legacy_tx.signatures[idx] != Signature.default()
                    and idx < len(legacy_results)
                    and legacy_results[idx]
                    for idx in range(legacy_tx.message.header.num_required_signatures)
                )
            except Exception:
                has_non_payer_valid_sig = False

        if not has_non_payer_valid_sig:
            raise ValueError("Signed transaction is missing a valid agent signature.")

    def _extract_mock_payload(self, vtx: VersionedTransaction) -> dict[str, Any]:
        msg_key = hashlib.sha256(bytes(vtx.message)).hexdigest()
        if msg_key in _MOCK_BUILDS_BY_MSG_SHA256:
            return dict(_MOCK_BUILDS_BY_MSG_SHA256[msg_key])
        return {}

    def _evaluate_mock_policy(self, payload: dict[str, Any], mock_signature: str) -> dict[str, Any]:
        if self.mock_paused:
            return {"signature": mock_signature, "status": "Rejected", "reason": "Paused"}

        invoice_id = str(payload.get("invoice_id", ""))
        vendor = str(payload.get("vendor", ""))
        raw_amount = payload.get("amount", Decimal("0"))
        amount = parse_usdc_amount(raw_amount) if raw_amount else Decimal("0")

        paid_invoices: set[str] = self.mock_state.setdefault("paid_invoices", set())
        if invoice_id and invoice_id in paid_invoices:
            return {"signature": mock_signature, "status": "Rejected", "reason": "DuplicateInvoice"}

        vendor_upper = vendor.upper()
        if (
            "ATTACKER" in vendor_upper
            or vendor == "4omWkvLXh6fvURUyLK25ZNQVU1cgsDG2nyddrqMAzgkU"
            or (self.mock_allowlist is not None and vendor not in self.mock_allowlist)
        ):
            return {"signature": mock_signature, "status": "Rejected", "reason": "VendorNotAllowed"}

        if amount > self.mock_per_tx_limit:
            return {"signature": mock_signature, "status": "Rejected", "reason": "OverPerTxLimit"}

        if amount > self.mock_approval_threshold:
            return {"signature": mock_signature, "status": "PendingApproval", "reason": None}

        if invoice_id:
            paid_invoices.add(invoice_id)
        return {"signature": mock_signature, "status": "Executed", "reason": None}


def build_payment(
    agent: str,
    invoice_id: str,
    vendor: str,
    amount: Decimal | float | int | str,
    *,
    base_url: str | None = None,
    shared_secret: str | None = None,
    mock: bool = False,
    http_client: httpx.Client | None = None,
) -> str:
    """Convenience wrapper calling ``RelayerClient.build_payment``."""
    client = RelayerClient(
        base_url=base_url,
        shared_secret=shared_secret,
        mock=mock,
        http_client=http_client,
    )
    return client.build_payment(agent=agent, invoice_id=invoice_id, vendor=vendor, amount=amount)


def submit_payment(
    signed_tx_b64: str,
    *,
    base_url: str | None = None,
    shared_secret: str | None = None,
    mock: bool = False,
    mock_scenario: str | None = None,
    mock_paused: bool = False,
    mock_state: dict[str, Any] | None = None,
    mock_response: MockResponseOverride | None = None,
    http_client: httpx.Client | None = None,
) -> dict[str, Any]:
    """Convenience wrapper calling ``RelayerClient.submit_payment``."""
    client = RelayerClient(
        base_url=base_url,
        shared_secret=shared_secret,
        mock=mock,
        mock_scenario=mock_scenario,
        mock_paused=mock_paused,
        mock_state=mock_state,
        mock_response=mock_response,
        http_client=http_client,
    )
    return client.submit_payment(signed_tx_b64)
