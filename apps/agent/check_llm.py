"""Diagnóstico del LLM del agente (no imprime la API key).

Uso (PowerShell, desde apps/agent con el venv activo):
    .venv\\Scripts\\python check_llm.py
"""
from __future__ import annotations

import os
import sys

from dotenv import load_dotenv

load_dotenv()
key = os.getenv("GEMINI_API_KEY", "").strip()
model = os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip()
fallback_model = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-3.6-flash").strip()
if not key:
    sys.exit("FALLA: GEMINI_API_KEY vacía en apps/agent/.env")
print(
    f"Key presente ({len(key)} caracteres). Modelo configurado: {model} "
    f"(fallback: {fallback_model})"
)

try:
    from google import genai
    from google.genai import types
except ImportError:
    sys.exit("FALLA: falta google-genai; corre: .venv\\Scripts\\pip install -r requirements.txt")

from agent import generate_with_fallback  # noqa: E402

client = genai.Client(
    api_key=key,
    http_options=types.HttpOptions(
        retry_options=types.HttpRetryOptions(attempts=1),
    ),
)
try:
    names = [m.name for m in client.models.list()]
    flash = [n for n in names if "flash" in n][:10]
    print(f"OK auth: la key lista {len(names)} modelos. Algunos flash: {flash}")
except Exception as exc:  # noqa: BLE001
    sys.exit(f"FALLA auth/listado: {type(exc).__name__}: {str(exc).replace(key, '***')[:300]}")

try:
    r, used_model = generate_with_fallback(
        client,
        primary_model=model,
        fallback_model=fallback_model,
        contents="Responde solo: OK",
        config=None,
    )
    print(f"OK generación con {used_model}: {(r.text or '').strip()[:50]}")
except Exception as exc:  # noqa: BLE001
    sys.exit(f"FALLA generación con {model} (fallback {fallback_model}): {type(exc).__name__}: {str(exc).replace(key, '***')[:300]}")
