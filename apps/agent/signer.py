"""Offline Solana transaction signer for the Mandate agent."""

from __future__ import annotations

import base64
import json
import os
from pathlib import Path

from solders.keypair import Keypair
from solders.message import Message, to_bytes_versioned
from solders.signature import Signature
from solders.transaction import Transaction, VersionedTransaction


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


def sign_transaction_base64(tx_b64: str, keypair: Keypair) -> str:
    """Sign a base64-encoded Solana Transaction or VersionedTransaction offline.

    Preserves any existing signatures (such as a relayer fee-payer signature)
    and never sends the transaction to an RPC node.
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
    if isinstance(msg, Message):
        tx = Transaction.from_bytes(raw)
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
