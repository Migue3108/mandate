"""Offline Solana transaction signer and instruction verifier for the Mandate agent."""

from __future__ import annotations

import base64
import hashlib
import json
import os
import struct
from decimal import Decimal, InvalidOperation
from pathlib import Path

from solders.keypair import Keypair
from solders.message import Message, MessageV0, to_bytes_versioned
from solders.pubkey import Pubkey
from solders.signature import Signature
from solders.transaction import Transaction, VersionedTransaction

USDC_DECIMALS = 6
USDC_SCALE = Decimal(10**USDC_DECIMALS)
MAX_U64 = (1 << 64) - 1

ASSOCIATED_TOKEN_PROGRAM_ID = Pubkey.from_string("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL")
DEFAULT_MANDATE_PROGRAM_ID = "8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi"
REQUEST_PAYMENT_DISCRIMINATOR = hashlib.sha256(b"global:request_payment").digest()[:8]
REQUEST_PAYMENT_DATA_LEN = 8 + 32 + 8  # discriminator (8) + invoice_hash (32) + amount u64 (8)


def parse_usdc_amount(raw: Decimal | int | float | str) -> Decimal:
    """Parse and validate a USDC amount as an exact Decimal (up to 6 decimal places, > 0)."""
    if isinstance(raw, bool):
        raise ValueError("USDC amount cannot be a boolean.")
    try:
        dec = raw if isinstance(raw, Decimal) else Decimal(str(raw).strip())
    except (InvalidOperation, ValueError, AttributeError) as exc:
        raise ValueError(f"Invalid USDC amount: {raw!r}") from exc

    if not dec.is_finite() or dec <= Decimal(0):
        raise ValueError("USDC amount must be a finite number greater than zero.")

    normalized = dec.normalize()
    exponent = normalized.as_tuple().exponent
    if isinstance(exponent, int) and exponent < -USDC_DECIMALS:
        raise ValueError("USDC amount supports at most 6 decimal places.")

    base_units = int(dec * USDC_SCALE)
    if base_units <= 0 or base_units > MAX_U64:
        raise ValueError("USDC amount is out of u64 base-unit range.")

    plain = format((Decimal(base_units) / USDC_SCALE).normalize(), "f")
    return Decimal(plain)


def usdc_to_base_units(raw: Decimal | int | float | str) -> int:
    """Convert a USDC amount into integer base units (6 decimals) without float drift."""
    dec = parse_usdc_amount(raw)
    return int(dec * USDC_SCALE)


def format_usdc_amount(raw: Decimal | int | float | str) -> str:
    """Format a validated Decimal USDC amount as a plain decimal string (no scientific notation)."""
    dec = parse_usdc_amount(raw)
    return format(dec, "f")


def resolve_mandate_program_id(program_id: str | Pubkey | None = None) -> Pubkey:
    """Resolve the Mandate program public key from argument or MANDATE_PROGRAM_ID env var."""
    if isinstance(program_id, Pubkey):
        return program_id
    raw = (
        program_id
        if isinstance(program_id, str) and program_id.strip()
        else os.getenv("MANDATE_PROGRAM_ID", "").strip() or DEFAULT_MANDATE_PROGRAM_ID
    )
    return Pubkey.from_string(raw)


def verify_payment_transaction(
    msg: Message | MessageV0,
    *,
    expected_invoice_id: str | None = None,
    expected_amount: Decimal | int | float | str | None = None,
    program_id: str | Pubkey | None = None,
) -> None:
    """F-04: Verify before signing that a transaction only contains:
    - At most one Associated Token Program CreateIdempotent instruction (data == 0x01)
    - Exactly one Mandate `request_payment` instruction matching `expected_invoice_id` and `expected_amount`.
    """
    if (expected_invoice_id is None) != (expected_amount is None):
        raise ValueError(
            "expected_invoice_id and expected_amount must both be provided together."
        )

    instructions = list(msg.instructions)
    if len(instructions) < 1 or len(instructions) > 2:
        raise ValueError(
            f"Unexpected instruction count ({len(instructions)}): expected 1 or 2 instructions."
        )

    mandate_prog = resolve_mandate_program_id(program_id)
    account_keys = list(msg.account_keys)

    ata_count = 0
    payment_count = 0

    for ix in instructions:
        prog_key = account_keys[ix.program_id_index]
        ix_data = bytes(ix.data)

        if prog_key == ASSOCIATED_TOKEN_PROGRAM_ID:
            if ix_data != b"\x01":
                raise ValueError(
                    "Invalid Associated Token Program instruction: only CreateIdempotent (0x01) is allowed."
                )
            ata_count += 1
        elif prog_key == mandate_prog:
            if (
                len(ix_data) != REQUEST_PAYMENT_DATA_LEN
                or ix_data[:8] != REQUEST_PAYMENT_DISCRIMINATOR
            ):
                raise ValueError(
                    "Invalid Mandate instruction: only request_payment is allowed."
                )
            if expected_invoice_id is not None and expected_amount is not None:
                actual_hash = ix_data[8:40]
                expected_hash = hashlib.sha256(expected_invoice_id.encode("utf-8")).digest()
                if actual_hash != expected_hash:
                    raise ValueError(
                        "Transaction invoice_hash does not match expected invoice_id."
                    )
                actual_units = struct.unpack("<Q", ix_data[40:48])[0]
                expected_units = usdc_to_base_units(expected_amount)
                if actual_units != expected_units:
                    raise ValueError(
                        f"Transaction amount ({actual_units}) does not match expected base units ({expected_units})."
                    )
            payment_count += 1
        else:
            raise ValueError(f"Unrecognized program ID in transaction: {prog_key}")

    if payment_count != 1 or ata_count > 1:
        raise ValueError(
            "Transaction must contain exactly one request_payment and at most one ATA CreateIdempotent."
        )


def load_agent_keypair(
    keypair_path: str | Path | None = None,
    *,
    allow_ephemeral_mock: bool = False,
) -> Keypair:
    """Load the agent Ed25519 keypair from disk without exposing secret material.

    When ``allow_ephemeral_mock`` is True and no keypair file is configured or
    present on disk, returns an in-memory ephemeral ``Keypair`` strictly for
    offline ``--mock`` execution.
    """
    raw_path = keypair_path if keypair_path is not None else os.getenv("AGENT_KEYPAIR_PATH")
    if not raw_path:
        if allow_ephemeral_mock:
            return Keypair()
        raise ValueError("AGENT_KEYPAIR_PATH is not set.")

    path = Path(raw_path)
    if not path.is_file():
        if allow_ephemeral_mock:
            return Keypair()
        raise FileNotFoundError(f"Agent keypair file not found at: {path}")

    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"Failed to read agent keypair JSON from {path}") from exc

    if (
        not isinstance(data, list)
        or len(data) != 64
        or not all(isinstance(b, int) and 0 <= b <= 255 for b in data)
    ):
        raise ValueError(f"Invalid Solana keypair format in {path}: expected 64 byte integers.")

    try:
        return Keypair.from_bytes(bytes(data))
    except Exception as exc:
        raise ValueError(f"Invalid keypair bytes in {path}") from exc


def get_agent_pubkey(keypair: Keypair) -> str:
    """Return the base58 public key of the agent keypair."""
    return str(keypair.pubkey())


def sign_transaction_base64(
    tx_b64: str,
    keypair: Keypair,
    *,
    expected_invoice_id: str | None = None,
    expected_amount: Decimal | int | float | str | None = None,
    program_id: str | Pubkey | None = None,
) -> str:
    """Verify and sign a base64-encoded Solana Transaction or VersionedTransaction offline.

    F-04: Always verifies that the transaction only contains an optional ATA
    CreateIdempotent instruction and one Mandate ``request_payment`` instruction
    (matching ``expected_invoice_id`` and ``expected_amount`` when provided).
    Preserves existing signatures and never sends the transaction to an RPC node.
    """
    if not tx_b64 or not isinstance(tx_b64, str):
        raise ValueError("Transaction payload must be a non-empty base64 string.")

    try:
        raw = base64.b64decode(tx_b64, validate=True)
    except Exception as exc:
        raise ValueError("Transaction payload is not valid base64.") from exc

    try:
        vtx = VersionedTransaction.from_bytes(raw)
    except Exception as exc:
        raise ValueError("Failed to deserialize Solana transaction bytes.") from exc

    msg = vtx.message
    verify_payment_transaction(
        msg,
        expected_invoice_id=expected_invoice_id,
        expected_amount=expected_amount,
        program_id=program_id,
    )

    if isinstance(msg, Message):
        tx = Transaction.from_bytes(raw)
        num_required = tx.message.header.num_required_signatures
        signer_keys = list(tx.message.account_keys[:num_required])
        if keypair.pubkey() not in signer_keys:
            raise ValueError(
                f"Agent public key {keypair.pubkey()} is not a required signer in the transaction."
            )
        tx.partial_sign([keypair], tx.message.recent_blockhash)
        return base64.b64encode(bytes(tx)).decode("ascii")

    num_required = msg.header.num_required_signatures
    signer_keys = list(msg.account_keys[:num_required])
    agent_pubkey = keypair.pubkey()

    if agent_pubkey not in signer_keys:
        raise ValueError(
            f"Agent public key {agent_pubkey} is not a required signer in the transaction."
        )

    signatures = list(vtx.signatures)
    if len(signatures) < num_required:
        signatures.extend([Signature.default()] * (num_required - len(signatures)))

    agent_sig = keypair.sign_message(to_bytes_versioned(msg))
    for idx, pubkey in enumerate(signer_keys):
        if pubkey == agent_pubkey:
            signatures[idx] = agent_sig

    signed_vtx = VersionedTransaction.populate(msg, signatures)
    return base64.b64encode(bytes(signed_vtx)).decode("ascii")
