# Estado de tareas de Antigravity (lo actualiza la coordinadora; lo lee Claude)

| Tarea | conversationId | Rama / Directorio | Estado | Resumen |
| --- | --- | --- | --- | --- |
| A1 | `2f856b71-7669-42a1-9f75-a830f0200801` | `..\wt-a1` (`feat/agent-core`) | lista para revisión | Agente Python 3.11 (commit `cb7c62a`): `relayer_client.py`, `signer.py`, `pollar_mcp.py`, `agent.py` + 8/8 unit tests y `--mock` verificados. |
| A2 | `7a6b4292-8963-4450-8533-ab76d59c9d15` | `..\wt-a2` (`feat/agent-demo`) | lista para revisión | 5 facturas JSON (`01_normal` y `02_duplicada` comparten `INV-2026-001`), `demo.py` (`normal`, `inyeccion`, `doble`, `grande`, `apagado`), 13/13 tests OK (commit `9d81a5f` sobre `feat/agent-core`). Árbol limpio. |
| A3 | `9d110ee4-7fd8-4dec-9235-5866464042ae` | `..\wt-a3` (`feat/web-cfo-ui`) | lista para revisión | UI CFO Next.js App Router + Tailwind (commit `988a2fa`): `lib/types.ts`, `lib/mock.ts`, `PaymentsTable`, `StatusBadge`, `KillSwitch`, `BudgetCard`, `/aprobar`. `npm run build` OK. |
| A4 | `a3b42014-876c-47cd-9e66-f3d52aa9748e` | `..\wt-a4` (`feat/docs-readme`) | lista para revisión | `README.md` (commit `8e40165`): Problema, Solución, Flujo, Pollar, Limitaciones devnet, Arquitectura Mermaid, Cómo correrlo y placeholders `TODO`. |
| A5 | `4f77acdd-65dc-4692-865f-eb93ab1b7d63` | `mandate/` | lanzada por Claude (Opus) | Toolchain + anchor build/test en `mandate/programs/mandate`. Prioridad 1 / camino crítico. |
| A6 | `b3967dec-53f4-4ef0-9987-61c668a3de00` | `..\wt-a6` (`feat/web-relayer`) | lanzada por Claude (Sonnet) | Pollar real + relayer en `apps/web`. |
| A7 | *(por lanzar)* | `..\wt-a7` (`feat/scripts-seed`) | pendiente | Claude la lanzará cuando A5 genere `packages/sdk/src/mandate.json`. |
