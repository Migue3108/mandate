# Informe de avance — Mandate (27 nov 2026, 19:00–22:55)

Coordinación: Claude (project manager y auditor). Desarrollo: agentes de Google Antigravity.
Bitácora detallada con cada decisión: [`docs/coordinacion-fase2.md`](../coordinacion-fase2.md).

## Resumen ejecutivo

**Mandate funciona de punta a punta en localnet.** El programa on-chain compila y pasa **8/8 tests**. Las **5 escenas del demo** corrieron contra el relayer real, con firmas de transacción como evidencia. La web tiene:
- panel del CFO;
- aprobación móvil;
- kill switch;
- portal del proveedor;
- página "Cómo funciona";
- placas para el video.

Una auditoría de seguridad encontró 1 hallazgo alto y 4 medios. Todos están corregidos y probados.

**Lo único que bloquea el deploy a devnet es fondear la llave del deployer** (el faucet rechazó el airdrop automático). Todo el trabajo está en la rama `integration`; **no se hizo merge a `main`**, porque ese paso es tuyo.

## Qué se construyó (tarea → rama → estado)

| Tarea | Qué | Rama | Estado |
| --- | --- | --- | --- |
| Programa on-chain | Vault USDC, presupuestos, reglas, aprobación del CFO, kill switch, anti doble pago | `integration` (`programs/mandate`) | Compila, 8/8 tests |
| A1 / A2 | Agente en Python (Gemini + MCP de Pollar + firma con `solders`) y 5 escenas del demo | `feat/agent-core`, `feat/agent-demo` | Integrado |
| A3 / A6 / A8 | Panel del CFO, Pollar (login por correo + Phantom vía SIWS), relayer, acciones on-chain del CFO | `feat/web-cfo-ui`, `feat/web-relayer`, `feat/web-onchain` | Integrado |
| A4 / A12 | README con datos reales | `feat/docs-readme`, `feat/readme-final` | Integrado |
| A5 | Toolchain con Docker (`solanafoundation/anchor:v0.31.1`), build y tests | — | Listo; Program ID `8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi` |
| A7 | Script de datos del demo (empresa, 2 deptos, 2 agentes, 2 proveedores) | `feat/scripts-seed` | Integrado |
| A9 / A16 / A22 | Rama `integration` con todas las ramas | `integration` | 35 commits sobre `main` |
| A10 | Runbook y guion del video (2:00, 7 escenas) | `feat/docs-demo` | Se está integrando (A23) |
| A11 / A18 | E2E en localnet de las 5 escenas, antes y después del hardening | `integration` | 5/5 OK |
| A13 / A19 | Pulido de UI (links al explorer, refresco 5 s, `/como-funciona`) y placas `/video/intro` y `/video/cierre` | `feat/web-polish`, `feat/video-slides` | Integrado |
| A14 / A15 | Auditoría de seguridad y corrección de hallazgos | `feat/security-review`, `fix/security-hardening` | Integrado |
| A20 | Pitch de 60 s y 10 preguntas del jurado | `feat/pitch` | Integrado (corregido) |
| A21 | Portal del proveedor `/proveedor` con login de Pollar y `RampWidget` | `feat/vendor-portal` | Integrado |

## Pruebas (evidencia)

- **`anchor test`: 8/8.** Pago normal, prompt injection, doble pago, pago grande aprobado por el CFO, solo el CFO aprueba, kill switch, F-03 (pausa del agente bloquea la aprobación) y F-07 (colisión de llaves).
- **E2E en localnet, 5/5** (`docs/build/e2e-localnet.md` §6):

| Escena | Resultado on-chain |
| --- | --- |
| normal (20 USDC) | `Executed` |
| inyección (5000 USDC a wallet atacante) | `Rejected` · `VendorNotAllowed` (no se movió dinero) |
| doble (misma factura) | `Rejected` · `DuplicateInvoice` |
| grande (800 USDC) | `PendingApproval` |
| apagado (kill switch) | `Rejected` · `Paused` |

- **Relayer sin credencial:** `/api/payments/build` responde 401.
- **Web:** `npm run build` OK con todas las rutas.
- **Agente Python:** tests unitarios OK.

## Auditoría (base IEEE 730, 1028, 1012, 29119, 29148 y 828; criterios en `.agents/rules/01-calidad.md`)

| Entrega | Veredicto | Motivo |
| --- | --- | --- |
| A11 E2E localnet | Aceptado | 5 escenas con firmas; corrigió 3 bugs de integración |
| A14 auditoría | Aceptado | 9 hallazgos con archivo:línea, escenario y recomendación |
| A15 hardening | Aceptado | 8/8 tests; CEI; relayer amarrado a la empresa propia; agente verifica la tx antes de firmar |
| A18 merge + re-E2E | Aceptado | Evidencia completa; se pidió conservar el informe original de A14 |
| A20 pitch (1.ª versión) | **Rechazado** | Afirmaba "desplegado en devnet" (falso) y "la primera" (no demostrable) |
| A20 pitch (corrección) | Aceptado | `grep` → 0 coincidencias |
| A21 portal del proveedor | Aceptado con mejora | Props de Pollar verificadas contra el SDK |
| A22 mejora de `RampWidget` | **Rechazado** | Esquivaba el tipado con un cast; la versión instalada (0.12.0) ignoraba las props |
| A22 corrección | Aceptado | Firma tipada sin cast; documentado que 0.12.1 aún no es estable en npm |

Hallazgos de seguridad corregidos:
- **F-01 (alta):** drenado de SOL del relayer.
- **F-03:** la pausa del agente se ignoraba al aprobar.
- **F-04:** el agente firmaba la transacción sin revisarla.
- **F-06, F-07, F-08 y F-09.**

Documentados como riesgo aceptado: **F-02** (renta de ATA en rechazos) y **F-05** (una factura rechazada no se puede reintentar con el mismo id).

**Observación de la captura del panel — CORREGIDA (A24, `integration` 2a96b42):**
- **Problema:** había pagos "Pendiente de aprobación" con motivo `OverPerTxLimit` u `OutsideHours`. Eso contradice al programa: esos motivos producen `Rejected`.
- **Corrección:** todo `PendingApproval` queda sin motivo, y la UI muestra "Supera umbral de aprobación automática".
- **Evidencia:** 0 pendientes con motivo; `npm run build` termina con exit 0; Python 15/15 tests OK.
- **Antes de grabar:** las capturas de `docs/informe/capturas/` son anteriores a este fix; conviene volver a tomarlas.

**Cierre (23:20):** A23 integró el runbook y el guion; `git branch --no-merged integration` sale vacío, así que todas las ramas están en `integration`.

## Modelos y cuota (decisiones)

- **Reparto:** al inicio todo corría en Gemini 4 Argon High. Lo repartí por tarea:
  - Argon para lo difícil;
  - Neon para tareas medianas;
  - Flash para documentación y coordinación;
  - Claude Opus/Sonnet en dos tareas.
- **Cuota de Claude/GPT en Antigravity:** se agotó a las 20:57; Sonnet la consumió en ~20 min. Queda 50% semanal y el límite de 5 h vuelve ~00:06. Desde ahí solo se usó Gemini.
- **No se activó "Enable Overages"** (cobra créditos): es decisión tuya.
- **Gemini al cierre:** 15% en 5 h (se recarga ~23:44) y 78% semanal.

## Incidentes

- **Mensaje en cola atorado:** un mensaje en cola de A5 se quedó esperando una ejecución cancelada y se perdieron ~20 min. Se resolvió enviándolo a mano.
- **Discord al frente:** se puso al frente y bloqueó los clics ~1 min. No se pidió acceso a Discord.
- **Mensaje que ya había salido:** uno que se quiso borrar ya se había enviado. La coordinadora se detuvo antes de duplicar agentes.

## Capturas

UI (`docs/informe/capturas/`): `01-panel-cfo-escritorio.png`, `02-aprobar-movil.png`, `03-como-funciona-escritorio.png`, `04-killswitch-confirmacion.png`.

Antigravity trabajando (`docs/informe/capturas-antigravity/`):
- `antigravity-a18-e2e-hardening.jpg`
- `antigravity-a19-placas-video.jpg`
- `antigravity-a20-evidencia-grep.jpg`
- `antigravity-a22-build-final.jpg`

## Actualización 28 nov, 00:14 — desplegado en devnet

- **Programa:** [`8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`](https://explorer.solana.com/address/8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi?cluster=devnet)
- **Verificación:** hecha por Claude directo en el RPC de devnet. El programa es ejecutable y su upgrade authority es el deployer.
- **IDL:** publicado on-chain.
- **Deployer:** le quedan 8.04 SOL.
- **Detalle:** `docs/build/deploy-devnet.md`.

El pendiente 1 de la lista siguiente está **resuelto**.

## Pendientes tuyos (en orden)

1. **Deploy a devnet.** Fondea `rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp` con ~3 SOL en https://faucet.solana.com (pide captcha). Luego, desde la rama `integration` en el contenedor Docker:
   ```bash
   anchor deploy --provider.cluster devnet --provider.wallet keys/deployer.json
   ```
   El program keypair ya está en `keys/mandate-keypair.json`. `keys/` está en `.gitignore`: **no lo subas**.
2. **`GEMINI_API_KEY`** en `apps/agent/.env` para que el agente use el LLM real. El E2E usó `--stub-llm`.
3. **Revisar `integration` y hacer merge a `main`**, luego push al repo público.
4. **Grabar el video** con `docs/demo-script.md` y las placas `/video/intro` y `/video/cierre`.
5. **Decidir si quieres activar overages** para usar Claude en Antigravity. Sin overages, Gemini vuelve ~23:44.

## Configuración de Pollar (00:20, 28-nov) — hecha por Claude en el dashboard

App **Tutankamon AI** (`cmwzmt4tk002e0imp9z0mb0f8`), Test mode. Get started: **4 de 5** (el 5.º se completa solo al crear la primera wallet de usuario desde el SDK, o sea, cuando el CFO haga login en la app).

| Elemento | Estado | Dónde quedó |
|---|---|---|
| Publishable key "Mandate web (hackathon)" | ✅ | `apps/web/.env.local` → `NEXT_PUBLIC_POLLAR_API_KEY` |
| Secret key "Mandate relayer (hackathon)" | ✅ (solo servidor) | `apps/web/.env.local` → `POLLAR_SECRET_KEY` |
| PAT MCP de solo lectura (apps/wallets/transactions, solo esta app) | ✅ | `apps/agent/.env` → `POLLAR_PAT`, `POLLAR_APP_ID` |
| Origin + redirect `http://localhost:3000` | ✅ | dashboard |
| Cadena Solana (custodia Pollar, wallet al login, firma "Always ask") | ✅ | dashboard |
| Tokens SOL + USDC devnet (`4zMMC9…JDncDU`) | ✅ habilitados | dashboard |
| Patrocinio de transferencias SOL y USDC (+ wallets externas como Phantom) | ✅ | dashboard |
| Fees | La app está en **créditos** (1000 créditos promo): Pollar paga fees y reservas desde sus wallets; no hace falta fondear una GAS wallet propia | — |
| Cash in and out | ✅ activado | dashboard |

Ninguna llave se imprimió ni se subió a git (`.env`, `.env.local` y `keys/` están en `.gitignore`).

## Estado de release — 02:55, sáb 28-nov (rama `integration`)

| Área | Estado | Evidencia |
|---|---|---|
| Programa Anchor en devnet | ✅ Desplegado | `docs/build/deploy-devnet.md` (Program ID `8UDy3v…7Vi`, verificado por RPC) |
| Seed devnet (empresa, 2 deptos, 2 agentes, 6 VendorRule) | ✅ | `docs/build/seed-devnet.md`; RPC independiente de Claude |
| Demo en vivo devnet (5 escenarios) | ✅ | `docs/build/demo-devnet.md`; vault 18 → 10 USDC verificado por RPC; firmas `4jdUgnkd…`, `5WFxHpgg…`, `unhVNfVV…`, `38hfwn85…` |
| Agente IA con Gemini real + fallback 503/429 | ✅ | `docs/build/llm-real.md`; pytest 17 passed (A26) + tests de seguridad (A31) |
| Rediseño frontend estilo solana.com | ✅ Aceptado tras 3 iteraciones de auditoría | `docs/build/redesign.md`, `docs/informe/capturas-redesign/` (6 páginas × 6 anchos) |
| Seguridad final | ✅ 5 Medium corregidos con tests | `docs/security-review-final.md` |
| README para jueces + guion 1:50 | ✅ | `README.md`, `docs/README-en.md`, `docs/demo-script.md` |
| Integración Pollar profunda (envío USDC patrocinado, Server API) | Aceptado (A32) | docs/build/pollar-api-notes.md; sendPayment chain SOLANA + GET /v3/wallets; lint/build exit 0; 15 tests |

**Cuotas Antigravity (02:50):** Claude/GPT agotada (semanal 0 %, sin overages). Gemini 5 h 12 % (reinicia ~04:45), semanal 56 %.

**Pendiente de Miguel (no delegable):**
1. Aprobar desde Phantom (`2rueEv…gU15`) el pago grande de 9 USDC (Hardware Corp) en `/aprobar` con la API key de Pollar activa.
2. Grabar el video ≤2 min con `docs/demo-script.md`.
3. Revisar `integration`, fusionar a `main` y hacer público el repo.
