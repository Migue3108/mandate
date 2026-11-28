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
model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
if not key:
    sys.exit("FALLA: GEMINI_API_KEY vacía en apps/agent/.env")
print(f"Key presente ({len(key)} caracteres). Modelo configurado: {model}")

try:
    from google import genai
except ImportError:
    sys.exit("FALLA: falta google-genai; corre: .venv\\Scripts\\pip install -r requirements.txt")

client = genai.Client(api_key=key)
try:
    names = [m.name for m in client.models.list()]
    flash = [n for n in names if "flash" in n][:10]
    print(f"OK auth: la key lista {len(names)} modelos. Algunos flash: {flash}")
except Exception as exc:  # noqa: BLE001
    sys.exit(f"FALLA auth/listado: {type(exc).__name__}: {str(exc)[:300]}")

try:
    r = client.models.generate_content(model=model, contents="Responde solo: OK")
    print(f"OK generación con {model}: {(r.text or '').strip()[:50]}")
except Exception as exc:  # noqa: BLE001
    sys.exit(f"FALLA generación con {model}: {type(exc).__name__}: {str(exc)[:300]}")
