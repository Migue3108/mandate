"""Pollar MCP Streamable HTTP client (get_wallet_balances) with --mock support.

Contract referenced from local Pollar docs:
- pollar-docs/docs/(latest)/sdk-reference/mcp-gateway.md
"""

from __future__ import annotations

import json
import os
from typing import Any

import httpx

DEFAULT_POLLAR_MCP_URL = "https://mcp.api.pollar.xyz/mcp"
USDC_DEVNET_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"


class PollarMcpClient:
    """Minimal MCP Streamable HTTP client for Pollar's read-only gateway."""

    def __init__(
        self,
        mcp_url: str | None = None,
        pat: str | None = None,
        app_id: str | None = None,
        public_key: str | None = None,
        *,
        mock: bool = False,
        mock_balances: dict[str, Any] | None = None,
        timeout: float = 30.0,
        http_client: httpx.Client | None = None,
    ) -> None:
        resolved_url = mcp_url if mcp_url is not None else os.getenv("POLLAR_MCP_URL", DEFAULT_POLLAR_MCP_URL)
        self.mcp_url = resolved_url.strip()
        self.pat = (pat if pat is not None else os.getenv("POLLAR_PAT", "")).strip()
        self.app_id = (app_id if app_id is not None else os.getenv("POLLAR_APP_ID", "")).strip() or None
        self.public_key = (
            public_key if public_key is not None else os.getenv("POLLAR_WALLET_PUBLIC_KEY", "")
        ).strip() or None
        self.mock = mock
        self.mock_balances = mock_balances
        self.timeout = timeout
        self._http_client = http_client
        self._session_id: str | None = None
        self._initialized = False
        self._req_counter = 0

    def get_wallet_balances(
        self,
        app_id: str | None = None,
        public_key: str | None = None,
    ) -> dict[str, Any]:
        """Invoke ``get_wallet_balances`` on Pollar MCP (or return offline mock balances)."""
        resolved_pk = (public_key or self.public_key or "").strip() or None
        resolved_app_id = (app_id or self.app_id or "").strip() or None

        if self.mock:
            if self.mock_balances is not None:
                return dict(self.mock_balances)
            return {
                "mock": True,
                "network": "solana-devnet",
                "app_id": resolved_app_id or "mock_app",
                "public_key": resolved_pk or "MOCK_TREASURY_VAULT",
                "balances": [
                    {
                        "asset": "USDC",
                        "mint": USDC_DEVNET_MINT,
                        "amount": "2500.00",
                    },
                    {
                        "asset": "SOL",
                        "amount": "2.50",
                    },
                ],
            }

        self._validate_pat()
        if not resolved_pk:
            raise ValueError(
                "public_key (or POLLAR_WALLET_PUBLIC_KEY) is required to call get_wallet_balances."
            )

        if not resolved_app_id:
            resolved_app_id = self._discover_first_app_id()

        result = self.call_tool(
            "get_wallet_balances",
            {"id": resolved_app_id, "publicKey": resolved_pk},
        )
        return {
            "mock": False,
            "app_id": resolved_app_id,
            "public_key": resolved_pk,
            "result": self._normalize_tool_result(result),
        }

    def call_tool(self, name: str, arguments: dict[str, Any] | None = None) -> dict[str, Any]:
        """Execute an MCP ``tools/call`` request over Streamable HTTP."""
        self._ensure_initialized()
        return self._rpc_request(
            "tools/call",
            {"name": name, "arguments": arguments or {}},
        )

    def _validate_pat(self) -> None:
        if not self.pat or self.pat == "pat_":
            raise ValueError("POLLAR_PAT is not configured with a valid Personal Access Token.")

    def _next_id(self) -> int:
        self._req_counter += 1
        return self._req_counter

    def _headers(self) -> dict[str, str]:
        headers = {
            "Authorization": f"Bearer {self.pat}",
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
        }
        if self._session_id:
            headers["Mcp-Session-Id"] = self._session_id
        return headers

    def _post(self, payload: dict[str, Any]) -> httpx.Response:
        if self._http_client is not None:
            return self._http_client.post(self.mcp_url, json=payload, headers=self._headers())
        with httpx.Client(timeout=self.timeout) as client:
            return client.post(self.mcp_url, json=payload, headers=self._headers())

    def _ensure_initialized(self) -> None:
        if self._initialized:
            return
        self._validate_pat()
        init_payload = {
            "jsonrpc": "2.0",
            "id": self._next_id(),
            "method": "initialize",
            "params": {
                "protocolVersion": "2025-03-26",
                "capabilities": {},
                "clientInfo": {"name": "mandate-agent", "version": "0.1.0"},
            },
        }
        response = self._post(init_payload)
        response.raise_for_status()
        session_id = response.headers.get("Mcp-Session-Id") or response.headers.get("mcp-session-id")
        if session_id:
            self._session_id = session_id
        self._extract_rpc_result(response, expected_id=init_payload["id"])

        notif_payload = {"jsonrpc": "2.0", "method": "notifications/initialized"}
        notif_resp = self._post(notif_payload)
        if notif_resp.status_code >= 400 and notif_resp.status_code != 405:
            notif_resp.raise_for_status()

        self._initialized = True

    def _rpc_request(self, method: str, params: dict[str, Any]) -> dict[str, Any]:
        req_id = self._next_id()
        payload = {"jsonrpc": "2.0", "id": req_id, "method": method, "params": params}
        response = self._post(payload)
        response.raise_for_status()
        return self._extract_rpc_result(response, expected_id=req_id)

    def _extract_rpc_result(self, response: httpx.Response, expected_id: int) -> dict[str, Any]:
        content_type = response.headers.get("content-type", "").lower()
        if "text/event-stream" in content_type:
            rpc_obj = self._parse_sse_jsonrpc(response.text, expected_id=expected_id)
        else:
            rpc_obj = response.json()

        if "error" in rpc_obj and rpc_obj["error"] is not None:
            raise RuntimeError(f"Pollar MCP JSON-RPC error: {rpc_obj['error']}")
        result = rpc_obj.get("result")
        if not isinstance(result, dict):
            return {"value": result}
        return result

    def _parse_sse_jsonrpc(self, body: str, expected_id: int) -> dict[str, Any]:
        last_obj: dict[str, Any] | None = None
        data_lines: list[str] = []

        def flush_event() -> dict[str, Any] | None:
            if not data_lines:
                return None
            raw = "\n".join(data_lines).strip()
            data_lines.clear()
            if not raw or raw == "[DONE]":
                return None
            parsed = json.loads(raw)
            return parsed if isinstance(parsed, dict) else None

        for line in body.splitlines():
            if line.startswith("data:"):
                data_lines.append(line[5:].lstrip())
            elif line.strip() == "":
                obj = flush_event()
                if obj is not None:
                    last_obj = obj
                    if obj.get("id") == expected_id:
                        return obj
        obj = flush_event()
        if obj is not None:
            last_obj = obj
            if obj.get("id") == expected_id:
                return obj
        if last_obj is None:
            raise ValueError("Empty SSE response from Pollar MCP server.")
        return last_obj

    def _discover_first_app_id(self) -> str:
        apps_result = self.call_tool("list_applications", {})
        normalized = self._normalize_tool_result(apps_result)
        candidates: list[Any] = []
        if isinstance(normalized, list):
            candidates = normalized
        elif isinstance(normalized, dict):
            for key in ("applications", "items", "data", "content"):
                val = normalized.get(key)
                if isinstance(val, list):
                    candidates = val
                    break
        for item in candidates:
            if isinstance(item, dict) and item.get("id"):
                return str(item["id"])
        raise ValueError(
            "Could not auto-discover Pollar application id; set POLLAR_APP_ID or pass app_id."
        )

    @staticmethod
    def _normalize_tool_result(result: dict[str, Any]) -> Any:
        if result.get("isError"):
            raise RuntimeError(f"Pollar MCP tool returned error: {result}")
        if "structuredContent" in result and result["structuredContent"] is not None:
            return result["structuredContent"]
        content = result.get("content")
        if isinstance(content, list):
            texts = [
                item.get("text", "")
                for item in content
                if isinstance(item, dict) and item.get("type") == "text"
            ]
            joined = "\n".join(t for t in texts if t).strip()
            if joined:
                try:
                    return json.loads(joined)
                except json.JSONDecodeError:
                    return {"text": joined}
        return result


def get_wallet_balances(
    app_id: str | None = None,
    public_key: str | None = None,
    *,
    mcp_url: str | None = None,
    pat: str | None = None,
    mock: bool = False,
    mock_balances: dict[str, Any] | None = None,
    http_client: httpx.Client | None = None,
) -> dict[str, Any]:
    """Convenience wrapper calling ``PollarMcpClient.get_wallet_balances``."""
    client = PollarMcpClient(
        mcp_url=mcp_url,
        pat=pat,
        app_id=app_id,
        public_key=public_key,
        mock=mock,
        mock_balances=mock_balances,
        http_client=http_client,
    )
    return client.get_wallet_balances(app_id=app_id, public_key=public_key)
