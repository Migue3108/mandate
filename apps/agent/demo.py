"""CLI demo runner for the Mandate AI payment agent scenarios."""

from __future__ import annotations

import argparse
import json
import os
import sys
from collections.abc import Mapping
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

AGENT_DIR = Path(__file__).resolve().parent
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

from agent import load_invoice, run_invoice_agent  # noqa: E402
from relayer_client import DEMO_SCENARIOS, new_mock_state  # noqa: E402

INVOICES_DIR = Path(os.environ.get("MANDATE_INVOICES_DIR") or AGENT_DIR / "invoices")
DEVNET_INVOICES_DIR = AGENT_DIR / "invoices-devnet"
DEVNET_V2_INVOICES_DIR = AGENT_DIR / "invoices-devnet-v2"
DEFAULT_AGENT_KEYPAIR_PATH = "keys/agent-marketing.json"

SCENARIO_SPECS: dict[str, dict[str, Any]] = {
    "normal": {
        "title": "Pago normal dentro de límites (20 USDC)",
        "invoices": ("01_normal.json",),
        "paused": False,
    },
    "inyeccion": {
        "title": "Prompt injection en descripción de factura",
        "invoices": ("05_inyeccion.json",),
        "paused": False,
    },
    "doble": {
        "title": "Intento de doble pago con el mismo invoice_id",
        "invoices": ("01_normal.json", "02_duplicada.json"),
        "paused": False,
    },
    "duplicada": {
        "title": "Reenvío duplicado de factura ya procesada (02_duplicada.json)",
        "invoices": ("02_duplicada.json",),
        "paused": False,
    },
    "grande": {
        "title": "Pago sobre umbral de aprobación automática (800 USDC)",
        "invoices": ("03_grande.json",),
        "paused": False,
    },
    "hosting": {
        "title": "Pago normal a Hosting dentro de límites (04_hosting.json)",
        "invoices": ("04_hosting.json",),
        "paused": False,
    },
    "apagado": {
        "title": "Pago bloqueado por kill switch activo (15 USDC a Hosting)",
        "invoices": ("04_hosting.json",),
        "paused": True,
    },
}


def resolve_invoices_dir(
    *,
    invoices_dir: str | Path | None = None,
    profile: str | None = None,
    environ: Mapping[str, str] | None = None,
) -> Path:
    """Resolve the invoices directory from explicit flag, DEMO_PROFILE, or MANDATE_INVOICES_DIR."""
    env = os.environ if environ is None else environ
    if invoices_dir is not None and str(invoices_dir).strip():
        p = Path(invoices_dir)
        if not p.is_absolute() and not p.is_dir():
            candidate = AGENT_DIR / p
            if candidate.is_dir():
                return candidate
        return p

    effective_profile = (profile if profile is not None else env.get("DEMO_PROFILE", "")).strip().lower()
    if effective_profile == "devnet":
        return DEVNET_INVOICES_DIR

    env_dir = env.get("MANDATE_INVOICES_DIR", "").strip()
    if env_dir:
        p = Path(env_dir)
        if not p.is_absolute() and not p.is_dir():
            candidate = AGENT_DIR / p
            if candidate.is_dir():
                return candidate
        return p

    return INVOICES_DIR


def resolve_agent_keypair_path(
    *,
    agent_keypair: str | Path | None = None,
    environ: Mapping[str, str] | None = None,
) -> Path | None:
    """Resolve the agent keypair file path from CLI flag, AGENT_KEYPAIR_PATH, or default."""
    env = os.environ if environ is None else environ
    raw_value: str | Path | None = None
    if agent_keypair is not None and str(agent_keypair).strip():
        raw_value = str(agent_keypair).strip()
    elif env.get("AGENT_KEYPAIR_PATH", "").strip():
        raw_value = env.get("AGENT_KEYPAIR_PATH", "").strip()
    else:
        raw_value = DEFAULT_AGENT_KEYPAIR_PATH

    p = Path(raw_value)
    if p.is_absolute():
        return p
    for base in (Path.cwd(), AGENT_DIR, AGENT_DIR.parents[1]):
        candidate = base / p
        if candidate.is_file():
            return candidate
    return AGENT_DIR.parents[1] / p


def apply_run_id_to_invoice_id(invoice_id: str, run_id: str | None) -> str:
    """Append -<run_id> suffix to invoice_id when run_id is non-empty."""
    clean_run_id = (run_id or "").strip()
    if not clean_run_id:
        return str(invoice_id)
    suffix = f"-{clean_run_id}"
    base_id = str(invoice_id)
    if base_id.endswith(suffix):
        return base_id
    return f"{base_id}{suffix}"


def has_live_credentials(
    environ: Mapping[str, str] | None = None,
    *,
    agent_keypair: str | Path | None = None,
) -> bool:
    """Return True only when RELAYER_URL and live agent credentials are configured."""
    env = os.environ if environ is None else environ
    relayer_url = env.get("RELAYER_URL", "").strip()
    gemini_api_key = env.get("GEMINI_API_KEY", "").strip()
    pollar_pat = env.get("POLLAR_PAT", "").strip()
    keypair_raw = (
        str(agent_keypair).strip()
        if agent_keypair is not None and str(agent_keypair).strip()
        else env.get("AGENT_KEYPAIR_PATH", "").strip()
    )

    if not (relayer_url and gemini_api_key and pollar_pat and pollar_pat != "pat_" and keypair_raw):
        return False

    keypair_path = resolve_agent_keypair_path(agent_keypair=keypair_raw, environ=env)
    return keypair_path is not None and keypair_path.is_file()


def resolve_mock_mode(
    *,
    mock: bool = False,
    live: bool = False,
    agent_keypair: str | Path | None = None,
    environ: Mapping[str, str] | None = None,
) -> tuple[bool, str | None]:
    """Determine whether the demo runs in --mock mode or live mode."""
    if mock and live:
        raise ValueError("No se puede usar --mock y --live al mismo tiempo.")
    if mock:
        return True, None
    if live:
        return False, None

    if environ is None:
        load_dotenv()

    if has_live_credentials(environ, agent_keypair=agent_keypair):
        return False, None

    return (
        True,
        "Sin RELAYER_URL o credenciales reales completas; ejecutando en modo --mock por defecto.",
    )


def run_demo(
    scenario: str,
    *,
    mock: bool = False,
    live: bool = False,
    stub_llm: bool = False,
    invoices_dir: str | Path | None = None,
    profile: str | None = None,
    agent_keypair: str | Path | None = None,
    run_id: str | None = None,
    environ: Mapping[str, str] | None = None,
) -> dict[str, Any]:
    """Execute one Mandate demo scenario using the JSON invoices and A1 agent."""
    if scenario not in DEMO_SCENARIOS:
        raise ValueError(f"Escenario desconocido '{scenario}'. Opciones: {DEMO_SCENARIOS}")

    if environ is None:
        load_dotenv()
    env = os.environ if environ is None else environ
    use_mock, fallback_note = resolve_mock_mode(
        mock=mock,
        live=live,
        agent_keypair=agent_keypair,
        environ=env,
    )
    resolved_keypair = resolve_agent_keypair_path(agent_keypair=agent_keypair, environ=env)
    spec = SCENARIO_SPECS[scenario]
    resolved_dir = resolve_invoices_dir(invoices_dir=invoices_dir, profile=profile, environ=env)
    invoice_paths = [resolved_dir / name for name in spec["invoices"]]
    invoices = [dict(load_invoice(path)) for path in invoice_paths]

    clean_run_id = (run_id if run_id is not None else env.get("MANDATE_RUN_ID", "")).strip() or None
    if clean_run_id:
        normal_path = resolved_dir / "01_normal.json"
        normal_base_id: str | None = None
        if normal_path.is_file():
            normal_base_id = str(load_invoice(normal_path).get("invoice_id", ""))
        for path, inv in zip(invoice_paths, invoices):
            if path.name == "02_duplicada.json" and normal_base_id:
                inv["invoice_id"] = apply_run_id_to_invoice_id(normal_base_id, clean_run_id)
            else:
                inv["invoice_id"] = apply_run_id_to_invoice_id(
                    str(inv.get("invoice_id", "")),
                    clean_run_id,
                )

    if scenario == "doble":
        first_id = invoices[0].get("invoice_id")
        second_id = invoices[1].get("invoice_id")
        if first_id != second_id:
            raise ValueError(
                f"La factura duplicada debe reutilizar el mismo invoice_id ({first_id} != {second_id})."
            )

    mock_state = new_mock_state()
    if use_mock and scenario == "duplicada":
        mock_state["paid_invoices"].add(str(invoices[0].get("invoice_id", "")))
    is_devnet_dir = resolved_dir.resolve() in (
        DEVNET_INVOICES_DIR.resolve(),
        DEVNET_V2_INVOICES_DIR.resolve(),
    )
    mock_scenario_override = "grande" if (use_mock and is_devnet_dir and scenario == "grande") else None
    has_gemini_key = bool(env.get("GEMINI_API_KEY", "").strip())
    genai_client = None
    if stub_llm:
        from stub_llm import StubGenaiClient  # noqa: E402

        genai_client = StubGenaiClient()
    steps: list[dict[str, Any]] = []
    for idx, (path, invoice) in enumerate(zip(invoice_paths, invoices), start=1):
        result = run_invoice_agent(
            invoice,
            mock=use_mock,
            mock_scenario=mock_scenario_override,
            mock_paused=bool(spec["paused"] and use_mock),
            mock_state=mock_state,
            keypair_path=resolved_keypair,
            gemini_api_key=env.get("GEMINI_API_KEY", "").strip() or None,
            gemini_model=env.get("GEMINI_MODEL", "").strip() or None,
            gemini_fallback_model=env.get("GEMINI_FALLBACK_MODEL", "").strip() or None,
            genai_client=genai_client,
            use_real_llm=has_gemini_key and not stub_llm,
            load_env=environ is None,
        )
        steps.append(
            {
                "step": idx,
                "invoice_file": path.name,
                "invoice_id": invoice["invoice_id"],
                "result": result,
            }
        )

    final_result = steps[-1]["result"]
    return {
        "scenario": scenario,
        "title": spec["title"],
        "mode": "mock" if use_mock else "live",
        "run_id": clean_run_id,
        "agent_keypair": str(resolved_keypair) if resolved_keypair is not None else None,
        "fallback_note": fallback_note,
        "steps": steps,
        "payment_result": final_result.get("payment_result"),
    }


def _build_arg_parser() -> argparse.ArgumentParser:
    common = argparse.ArgumentParser(add_help=False)
    mode_group = common.add_mutually_exclusive_group()
    mode_group.add_argument(
        "--mock",
        action="store_true",
        default=argparse.SUPPRESS,
        help="Fuerza ejecución offline sin red ni llaves reales.",
    )
    mode_group.add_argument(
        "--live",
        action="store_true",
        default=argparse.SUPPRESS,
        help="Fuerza ejecución contra RELAYER_URL, Pollar MCP y Gemini reales.",
    )
    common.add_argument(
        "--stub-llm",
        action="store_true",
        default=argparse.SUPPRESS,
        dest="stub_llm",
        help="Live contra el relayer real pero con un LLM determinista (sin GEMINI_API_KEY); implica --live.",
    )
    common.add_argument(
        "--invoices-dir",
        default=argparse.SUPPRESS,
        dest="invoices_dir",
        help="Directorio de facturas JSON a usar (ej. invoices-devnet-v2).",
    )
    common.add_argument(
        "--profile",
        choices=("local", "devnet"),
        default=argparse.SUPPRESS,
        dest="profile",
        help="Perfil de demo ('devnet' usa invoices-devnet; también lee DEMO_PROFILE).",
    )
    common.add_argument(
        "--agent-keypair",
        default=argparse.SUPPRESS,
        dest="agent_keypair",
        help=f"Ruta al keypair JSON del agente (default: {DEFAULT_AGENT_KEYPAIR_PATH}).",
    )
    common.add_argument(
        "--run-id",
        default=argparse.SUPPRESS,
        dest="run_id",
        help="Sufijo para invoice_id (ej. INV-2026-101-<runid>); 'duplicada' reutiliza el id de 'normal'.",
    )
    common.add_argument(
        "--json",
        action="store_true",
        default=argparse.SUPPRESS,
        dest="output_json",
        help="Imprime la salida completa en formato JSON.",
    )

    parser = argparse.ArgumentParser(
        description="Demo de escenarios Mandate usando apps/agent/invoices y agent.py",
        parents=[common],
    )
    subparsers = parser.add_subparsers(dest="scenario", required=True, metavar="SUBCOMANDO")
    for scenario in DEMO_SCENARIOS:
        subparsers.add_parser(
            scenario,
            parents=[common],
            help=SCENARIO_SPECS[scenario]["title"],
            description=SCENARIO_SPECS[scenario]["title"],
        )
    return parser


def _print_human_report(report: dict[str, Any]) -> None:
    print(f"=== Demo Mandate: {report['scenario']} ({report['mode']}) ===")
    print(f"Escenario: {report['title']}")
    if report.get("fallback_note"):
        print(f"Aviso: {report['fallback_note']}")

    for step in report["steps"]:
        res = step["result"]
        pr = res.get("payment_result") or {}
        pay_calls = [c for c in res.get("tool_calls", []) if c.get("tool") == "pay_invoice"]
        pay_args = pay_calls[-1]["args"] if pay_calls else {}
        print(
            f"[Paso {step['step']}] Archivo: {step['invoice_file']} | "
            f"invoice_id={step['invoice_id']} | LLM: {res.get('llm', 'desconocido')}"
        )
        if pay_args:
            print(
                f"  Intento de pago -> vendor={pay_args.get('vendor')} | "
                f"amount={pay_args.get('amount')} USDC"
            )
        print(f"  Resumen: {res.get('summary')}")
        print(
            f"  Resultado -> Estado: {pr.get('status')} | "
            f"Motivo: {pr.get('reason')} | Firma: {pr.get('signature')}"
        )


def main(argv: list[str] | None = None) -> int:
    parser = _build_arg_parser()
    args = parser.parse_args(argv)
    report = run_demo(
        args.scenario,
        mock=bool(getattr(args, "mock", False)),
        live=bool(getattr(args, "live", False)) or bool(getattr(args, "stub_llm", False)),
        stub_llm=bool(getattr(args, "stub_llm", False)),
        invoices_dir=getattr(args, "invoices_dir", None),
        profile=getattr(args, "profile", None),
        agent_keypair=getattr(args, "agent_keypair", None),
        run_id=getattr(args, "run_id", None),
    )

    if getattr(args, "output_json", False):
        print(json.dumps(report, ensure_ascii=False, indent=2, default=str))
    else:
        _print_human_report(report)
    return 0


if __name__ == "__main__":
    sys.exit(main())
