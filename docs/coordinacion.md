# Órdenes para la conversación coordinadora de Antigravity

Escritas por Claude (tech lead remoto). Claude no puede ejecutar PowerShell en esta PC, así que tú,
coordinadora, ejecutas el puente y reportas en `docs/estado-antigravity.md`, que Claude lee.

## 0. Un worktree por tarea (OBLIGATORIO antes de lanzar)

Cuatro agentes en la misma carpeta cambiando de rama se pisan los archivos. Cada tarea trabaja en su
propio worktree, hermano de `mandate/`:

```powershell
git worktree add ..\wt-a1 -b feat/agent-core
git worktree add ..\wt-a3 -b feat/web-cfo-ui
git worktree add ..\wt-a4 -b feat/docs-readme
```

A2 se crea después, desde la rama de A1: `git worktree add ..\wt-a2 -b feat/agent-demo feat/agent-core`.
Al aprobar cada plan, dile al agente la ruta absoluta de SU worktree y que no toque `mandate/` ni otros worktrees.

## 1. Lanzar las tareas (desde la raíz `mandate/`, en PowerShell)

```powershell
powershell -ExecutionPolicy Bypass -File scripts/ask-antigravity.ps1 -Action start -Task A1
powershell -ExecutionPolicy Bypass -File scripts/ask-antigravity.ps1 -Action start -Task A3
powershell -ExecutionPolicy Bypass -File scripts/ask-antigravity.ps1 -Action start -Task A4
```

Lanza A2 cuando A1 esté lista para revisión. Anota cada `conversationId` en `docs/estado-antigravity.md`.

## 2. Revisar cada plan antes de aprobar

Usa `-Action status -ConversationId <id> -Wait`. Aprueba SOLO si el plan cumple todo lo de su tarea;
si no, responde con `-Action send` diciendo qué corregir.

Criterios comunes (rechaza si falla cualquiera):
- Trabaja solo en su worktree (`..\wt-a1`, etc.). Rama propia: A1 `feat/agent-core`, A2 `feat/agent-demo`, A3 `feat/web-cfo-ui`, A4 `feat/docs-readme`.
- No toca `programs/`, no crea ni lee llaves reales, no escribe `.env` (solo `.env.example`).
- No inventa APIs de Pollar: si usa una, cita el archivo de `../pollar-docs` o `../pollar` de donde salió.

A1 (agente Python):
- `apps/agent/` con `requirements.txt` y venv; módulos `relayer_client.py`, `signer.py`, `pollar_mcp.py`, `agent.py`.
- Contrato del relayer EXACTO: `POST {RELAYER_URL}/api/payments/build` con JSON
  `{agent, invoice_id, vendor, amount}` → `{tx: <base64>}`; `POST {RELAYER_URL}/api/payments/submit`
  con `{tx: <base64 firmada>}` → `{signature, status, reason}`.
- `signer.py` firma la tx base64 con `solders` (VersionedTransaction o Transaction) SIN enviarla.
- `pollar_mcp.py` habla MCP por Streamable HTTP a `POLLAR_MCP_URL` con `Authorization: Bearer $POLLAR_PAT`.
- Modo `--mock` que responda sin red. El LLM es Gemini (`google-genai`) con tools `check_balance` y `pay_invoice`.
- El prompt de sistema NO debe intentar "defenderse" de la inyección: el punto del demo es que el
  programa on-chain bloquea aunque el modelo se deje engañar.

A2 (facturas y demo):
- Depende de A1: trabaja en `feat/agent-demo` creada desde `feat/agent-core` cuando A1 termine
  (mientras tanto, solo las 5 facturas JSON).
- `demo.py normal|inyeccion|doble|grande|apagado`; `doble` reusa EXACTAMENTE el mismo `invoice_id`.

A3 (UI CFO):
- Next.js App Router + TypeScript + Tailwind en `apps/web`, sin lógica on-chain; datos en `lib/mock.ts`.
- Tipos en `lib/types.ts`: `PaymentStatus = "Executed" | "Rejected" | "PendingApproval"`;
  `RejectReason = "VendorNotAllowed" | "OverPerTxLimit" | "OverDailyLimit" | "OutsideHours" | "Paused" | "InsufficientBudget"`.
- Debe compilar con `npm run build`.

A4 (README):
- Secciones pedidas, en español; diagrama mermaid; placeholders `TODO` para program ID y video.
- Sección "Limitaciones en devnet": rampa MXN/SPEI y bridge solo mainnet; la wallet de correo no firma
  instrucciones del programa (por eso Phantom); el relayer paga el fee de las llamadas al programa.

## 3. Al terminar cada tarea

- Verifica `git branch -a`, `git status` y `git diff main...<rama> --stat`.
- NO hagas merge a `main`. Claude revisa las ramas y Miguel hace el merge.
- Actualiza `docs/estado-antigravity.md` con: tarea, conversationId, rama, estado
  (lanzada / plan en revisión / implementando / lista para revisión / bloqueada), y una línea de resumen.

## 4. Avisos de Claude (27 nov, 19:15)

- Claude escribió el programa on-chain en `mandate/` (sin commit): `programs/mandate/`, `tests/mandate.ts`,
  `Anchor.toml`, `Cargo.toml`, `package.json`, `tsconfig.json`. **No los agregues a `main`.** Un humano los
  commitea en la rama `feat/program-core` después de correr `anchor build` y `anchor test`.
- A3: `RejectReason` final del programa (actualiza `lib/types.ts`):
  `"None" | "Paused" | "VendorNotAllowed" | "OverPerTxLimit" | "OverDailyLimit" | "OutsideHours" | "InsufficientBudget" | "InsufficientFunds" | "RejectedByApprover"`.
  En la UI, `None` no se muestra; `RejectedByApprover` = "Rechazado por el CFO".
- Contrato del relayer para cuentas e instrucciones: ver `programs/mandate/README.md`.
