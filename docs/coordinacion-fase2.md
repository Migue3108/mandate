# Fase 2 — órdenes de Claude (coordinador) · 27 nov 19:10

Revisé feat/agent-core, feat/web-cfo-ui y feat/docs-readme: aprobadas en lo general. Sigue sin hacer merge a main
(Miguel hace los merges). Todas las tareas nuevas van con plan YA aprobado por Claude: el agente ejecuta sin esperar
aprobación y reporta al final. Lanza A5 y A6 ya, en paralelo. A7 cuando A5 tenga el IDL.

## A5 — Toolchain + anchor build/test (PRIORIDAD 1, camino crítico)
Worktree: trabaja directo en `mandate/` (ahí están los archivos del programa, sin commit). Prompt para el agente:

/tarea [Plan aprobado por Claude: no esperes aprobación]. Compila y prueba el programa Anchor de mandate/programs/mandate
(Claude lo escribió sin compilar). 1) PowerShell: `wsl -l -v`. Si no hay Ubuntu en WSL2, NO instales WSL (requiere
reinicio): escribe mandate/docs/build/estado-toolchain.md y termina. 2) En Ubuntu WSL2 instala lo que falte: Rust (rustup),
Solana CLI de Anza canal stable, Node 20+, Anchor 0.31.1 con avm. 3) Copia mandate/ SIN node_modules ni .git a
~/mandate-build en WSL; ahí `npm install`, `anchor build`, `anchor keys sync`, `anchor build`, `anchor test`. Si falta
~/.config/solana/id.json créalo con `solana-keygen new --no-bip39-passphrase`. 4) Si hay errores de compilación, corrígelos
con cambios MÍNIMOS sin cambiar la lógica de las reglas; copia los archivos corregidos a mandate/programs/mandate y documenta
cada cambio en mandate/docs/build/cambios-programa.md. 5) Copia de vuelta Anchor.toml y programs/mandate/src/lib.rs (con el
program ID de keys sync) y target/deploy/mandate-keypair.json a mandate/keys/mandate-keypair.json (NUNCA lo imprimas).
6) Guarda salidas en mandate/docs/build/anchor-build.log y anchor-test.log. 7) Copia target/idl/mandate.json y
target/types/mandate.ts a mandate/packages/sdk/src/. Prohibido: deploy, commits, push. Resume versiones, si compiló y
cuántos tests pasaron.

## A6 — Web: Pollar real + relayer (rama feat/web-relayer creada desde feat/web-cfo-ui, worktree ..\wt-a6)
/tarea [Plan aprobado por Claude: no esperes aprobación]. En apps/web:
1) Actualiza lib/types.ts: RejectReason agrega "InsufficientFunds" | "RejectedByApprover" (y "None", que no se muestra).
   En UI: RejectedByApprover = "Rechazado por el CFO", InsufficientFunds = "Fondos insuficientes en el vault".
2) Integra Pollar: instala @pollar/core, @pollar/react y @pollar/solana-wallet-standard-adapter (0.12.x). Envuelve la app en
   PollarProvider con NEXT_PUBLIC_POLLAR_API_KEY y los adapters de solanaWalletStandardAdapters(); agrega WalletButton
   (login por correo) y conexión de Phantom. Toma el patrón EXACTO de ../pollar/examples/solana-web/src y de
   ../pollar-docs/docs/(latest)/sdk-reference/pollar-react.md; no inventes props. Si falta la API key, la UI sigue en modo mock.
3) Relayer como API routes: app/api/payments/build/route.ts y app/api/payments/submit/route.ts con el contrato de
   docs/coordinacion.md (amount llega en USDC decimales -> convertir a unidades base ×1e6 con BigInt, sin floats).
   build: deriva PDAs según programs/mandate/README.md, antepone createAssociatedTokenAccountIdempotentInstruction para el
   vendor, arma request_payment con @coral-xyz/anchor usando el IDL de packages/sdk/src/mandate.json (si aún no existe,
   deja el código listo detrás de un import dinámico y responde 503 "IDL pendiente"), feePayer = relayer, devuelve
   {tx: base64} sin firmar por el agente. submit: verifica que la tx solo contenga instrucciones de ATA idempotente y
   request_payment del programa Mandate (rechaza cualquier otra cosa: el relayer NO firma lo que no reconoce), agrega la
   firma del relayer (RELAYER_KEYPAIR_PATH), envía y devuelve {signature, status, reason} leyendo la cuenta PaymentRequest.
4) npm run build debe pasar. Prohibido: llaves reales en el repo, merge a main.

## A7 — Seed de devnet (cuando exista packages/sdk/src/mandate.json; rama feat/scripts-seed, worktree ..\wt-a7)
/tarea [Plan aprobado por Claude]. scripts/seed.ts (ts-node): crea empresa (approver = APPROVER_PUBKEY del .env),
deptos "marketing" e "infra" (5000 USDC/30 días), 2 agentes (llaves en keys/, límites: max_per_tx 1000, max_per_day 2000,
umbral 100, 24 h), 2 proveedores permitidos ("API de datos", "Hosting") y escribe las direcciones en
scripts/seed-output.json (sin llaves privadas). Cluster por variable (default devnet). No lo ejecutes contra devnet: solo
deja `npm run seed` listo y probado en localnet si A5 dejó el toolchain.

## Reporte
Actualiza docs/estado-antigravity.md con A5, A6, A7 (conversationId, rama, estado, resumen) cada vez que algo cambie.

## Modelos y cuota (decisión de Claude, 19:07)
Cuota al inicio: Gemini 5h 82% / semanal 95%; Claude+GPT 100%. Se reparte para no agotar ninguna:
| Conversación | Modelo | Por qué |
| --- | --- | --- |
| Coordinadora | Gemini 3.8 Flash Medium | Solo seguimiento y estado; tarea ligera |
| A5 toolchain + build | Claude Opus 5.5 Medium | Arreglar Rust/Anchor es lo más difícil; cuota Claude intacta |
| A6 Pollar + relayer | Claude Sonnet 5.5 Medium | TypeScript con seguridad; buen rendimiento a menor costo |
| A7 seed | Gemini 4 Neon Medium | Script acotado |
| Reviews/verificaciones cortas | Gemini 3.8 Flash | Barato |
Regla: si la cuota de 5 h de un grupo baja de 25%, las tareas nuevas van al otro grupo y la coordinadora pausa el polling.

## Revisión 19:27 (Claude)
- A5 sin Ubuntu en WSL2 → aprobada compilación con Docker (Docker Desktop 29.7.2 ya instalado). A5 pasa a Gemini 4 Argon
  Medium: la cuota Claude/GPT bajó a 65% (5 h) y 83% (semanal) en 20 min; Gemini 80%.
- A6 revisado: relayer correcto (solo firma [ATA idempotente, request_payment], exige firma del agente, BigInt). Aprobado.
- Pendiente (lanzar con IDL): A7 seed (Gemini 4 Neon) y A8 acciones on-chain del CFO en la web: approve/reject/set_paused
  firmados con Phantom vía pollar.signSolanaTransaction + panel leyendo cuentas PaymentRequest/Department reales (getProgramAccounts),
  rama feat/web-onchain desde feat/web-relayer (Gemini 4 Argon Medium).

## Revisión 19:50 (Claude)
- A5 estuvo 20 min parado (mensaje en cola tras cancelar). Enviado a mano; ya compila con Docker en Gemini 4 Argon.
- Lanzados en paralelo para no esperar el IDL: A8 'CFO Panel On-Chain Integration' (Gemini 4 Argon, feat/web-onchain)
  y A7 'Mandate Agent A7 Seed Script' (Gemini 4 Neon, feat/scripts-seed). Ambos cargan el IDL en runtime.
- Cuota: Gemini 5h 77% / semanal 94%; Claude+GPT 5h 63% / semanal 82%.

## Revisión 20:13 (Claude)
- A5: imagen solanafoundation/anchor:v0.31.1 en Docker; resolvió zeroize_derive (edition2024) fijando Cargo.lock; corriendo anchor build → test.
- A7 (seed) y A8 (panel on-chain) terminados y revisados: aprobados. /api/cfo/build arma tx sin firmar; el programa exige approver.
- Nuevas: A9 integración (conv. de A7, Gemini 4 Neon): rama `integration` con merge de todas las ramas, sin programa aún.
  A10 docs demo (conv. de A8, ahora Gemini 3.8 Flash): docs/runbook-demo.md + docs/demo-script.md en feat/docs-demo.
- Cuota: Gemini 5h 60% / sem 89%; Claude+GPT 5h 63% / sem 82%. Próximas tareas nuevas → Claude Sonnet.
- Incidente: Discord se ponía al frente y bloqueaba los clics; se resolvió solo en ~1 min.

## Revisión 20:35 (Claude)
- A5 COMPLETO: el programa compiló sin cambios de lógica; 6/6 tests verdes. Program ID 8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi.
  IDL en packages/sdk/src/mandate.json. Program keypair en keys/ (gitignored).
- A9 COMPLETO: rama integration con las 7 ramas unidas. A10 COMPLETO: runbook + guion del video (feat/docs-demo), revisado.
- Lanzado A11 'Integration And E2E Localnet Testing' (Claude Sonnet 5.5): programa a integration, E2E de las 5 escenas
  en localnet (Docker) y deploy a devnet (faucet; si falla, documenta la dirección del deployer para Miguel).
- Cuota: Gemini 5h 54% / sem 88%; Claude+GPT 5h 61% / sem 81%.

## Revisión 20:57 (Claude)
- A11 (Claude Sonnet) metió el programa + IDL a integration (2 commits) y desplegó en localnet (Docker), pero se agotó la
  cuota de modelos de terceros: Claude/GPT 5h 0% (vuelve 00:06), semanal 50%. NO se activaron overages (cobro; decide Miguel).
- A11 sigue en Gemini 4 Argon: seed, relayer, 5 escenas E2E y deploy a devnet.
- Regla nueva: hasta mañana solo modelos Gemini (Argon = difícil, Neon/Flash = ligero). Guardar el 50% semanal de Claude.
- Cuota Gemini: 5h 52% (reset ~23:45) / semanal 88%.

## 20:59 — Miguel: usar la cuota Gemini de 5 h (reset ~23:45) y mantener el flujo
Lanzadas en paralelo (todas Gemini, cada una en su worktree desde integration):
| Tarea | Conversación | Modelo | Rama |
| --- | --- | --- | --- |
| A11 E2E localnet + deploy devnet | Integration And E2E Localnet Testing | Gemini 4 Argon | integration |
| A12 README final | Actualización del README Final | Gemini 3.8 Flash | feat/readme-final |
| A13 Pulido de UI para el video | UI Polish For Demo Video | Gemini 4 Neon | feat/web-polish |
| A14 Revisión de seguridad | Security Review And Thre... | Gemini 4 Argon | feat/security-review |

## Revisión 21:19 (Claude)
- A11 COMPLETO: E2E localnet 5/5 escenas OK contra relayer real (normal Executed; inyeccion Rejected VendorNotAllowed;
  doble Rejected DuplicateInvoice; grande PendingApproval; apagado Rejected Paused). 3 bugs de integración corregidos.
  Deploy devnet BLOQUEADO: faucet rate-limited 3/3. ACCIÓN MIGUEL: fondear rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp
  (~3 SOL devnet, faucet.solana.com) y correr `anchor deploy --provider.cluster devnet --provider.wallet keys/deployer.json`.
- A12 README final, A13 pulido UI, A14 auditoría: COMPLETOS. Auditoría: 1 alta (F-01 drenado de SOL del relayer),
  4 medias (F-02..F-05), 3 bajas, 1 info.
- Nuevas: A15 fix/security-hardening (conv. A14, Gemini 4 Argon): F-01, F-03, F-04, F-06, F-07, F-08, F-09 + tests + IDL nuevo.
  A16 merge de readme/polish/security-review a integration (conv. A12, Gemini 3.8 Flash).
  A17 capturas de la UI con Playwright → docs/informe/capturas (conv. A13, Gemini 4 Neon).
- Cuota: Gemini 5h 43% (reset ~23:45) / sem 85%; Claude+GPT 5h 0% / sem 50%.

## Revisión 21:42 (Claude) — ciclo de 12 min a pedido de Miguel
- A15 COMPLETO: fix/security-hardening, anchor test 8/8 (incluye F-03 y F-07). CEI aplicado. Revisado y aprobado.
- A16 COMPLETO: integration tiene readme-final, web-polish y security-review + sección de seguridad en README.
- A17 COMPLETO: 4 capturas en docs/informe/capturas.
- Nuevas (cuota Gemini 5h 29%, reset ~23:44 → solo 2 tareas): A18 merge fix/security-hardening → integration +
  anchor test + re-E2E localnet (conv. 'Execution Of Mandate Phase 2', Gemini 4 Neon). A19 placas /video/intro y
  /video/cierre (conv. 'Security Review And Threat Model', Gemini 3.8 Flash, feat/video-slides).

## Revisión 21:57 (Claude)
- A19 COMPLETO: /video/intro y /video/cierre (feat/video-slides), build OK.
- A18 en curso: merge del hardening en integration OK, anchor test 8/8; corriendo E2E de 5 escenas.
- Nueva: A20 docs/pitch.md (pitch 60 s + 10 preguntas del jurado), conv. 'Security Review...', Gemini 3.8 Flash.
- Cuota Gemini 5h 25% (reset ~23:44), sem 81%.

## Revisión 22:11 (Claude) — auditoría IEEE (01-calidad.md)
| Entrega | Veredicto | Motivo / evidencia |
| --- | --- | --- |
| A18 merge hardening + re-E2E (integration e594ab5) | ACEPTADO | anchor test 8/8; /api/payments/build sin header → 401; 5 escenas con firmas en docs/build/e2e-localnet.md §6 |
| A18 efecto colateral | OBSERVACIÓN | docs/security-review.md reemplazado por versión de remediación (105→45 líneas); se pidió restaurar el original como security-review-a14.md (IEEE 1028) |
| A20 pitch (feat/pitch 88b5c60) | RECHAZADO | Afirma 'desplegado en Solana Devnet' (falso: deploy pendiente de fondeo) y superlativo 'la primera'; devuelto con correcciones + grep como evidencia |
- Nuevas: A21 portal del proveedor /proveedor con Pollar login + RampWidget (conv. 'Execution Of Mandate Phase 2', Gemini 4 Neon, feat/vendor-portal).
  A20 corrige pitch + restaura informe A14 (Gemini 3.8 Flash).
- Cuota Gemini 5h 22% (reset ~23:44), sem 80%. Si se agota: Claude desarrolla directamente (regla de Miguel 22:08).

## Revisión 22:26 (Claude) — auditoría IEEE
| Entrega | Veredicto | Motivo / evidencia |
| --- | --- | --- |
| A20 corrección del pitch (feat/pitch f7d9241) | ACEPTADO | git grep 'desplegado'/'primera' → 0 coincidencias (exit 1); informe A14 restaurado (105 líneas) con nota IEEE 1028 |
| A21 portal proveedor (feat/vendor-portal b43d4f5) | ACEPTADO con mejora menor | Props verificadas contra el SDK: usePollar {isAuthenticated, wallet, wallets, walletBalance, refreshWalletBalance, openLoginModal, logout} y RampWidget {onClose} existen. Falta prellenar initial MX/MXN/sell y language 'es' → incluido en A22 |
- Nueva: A22 integración final (merge video-slides, pitch, vendor-portal + mejora RampWidget), conv. 'Security Review...', Gemini 3.8 Flash.
- Cuota Gemini 5h 17% (reset ~23:44), sem 79%: una sola tarea activa.

## Revisión 22:40 (Claude) — auditoría IEEE
| Entrega | Veredicto | Motivo / evidencia |
| --- | --- | --- |
| A22 merges video-slides, pitch, vendor-portal → integration (af6590e, 5371446, c86c6f6) | ACEPTADO | security-review.md enlaza security-review-a14.md (105 líneas conservadas) |
| A22 mejora RampWidget (5fc6faa) | RECHAZADO | Cast `as Record<string, unknown>` esquiva tipos; @pollar/react instalado = 0.12.0 cuyo RampWidgetProps solo tiene onClose (dist/index.d.ts:622) → props ignoradas en silencio. Pedido: subir a ^0.12.1 o revertir sin cast |

## Revisión 22:53 (Claude)
| A22-fix (ff31987) | ACEPTADO | @pollar/react estable en npm = 0.12.0 (0.12.1 solo RC); revertido a firma tipada sin cast, documentado; npm run build OK con rutas /, /aprobar, /como-funciona, /proveedor, /video/intro, /video/cierre y API |

## Revisión 23:07 (Claude)
| A23 merge feat/docs-demo + docs actualizados (a95cb88) | ACEPTADO | git branch --no-merged integration vacío; sin 'desplegado en'; runbook 6 y guion 1 menciones del header del relayer |
- Lanzado A24 (Gemini 3.8 Flash): consistencia de mocks (PendingApproval sin motivo) en integration.
- Cuota Gemini 5h 14% (reset ~23:44), sem 78%; Claude/GPT 5h 0% (reset ~00:06), sem 50%.

## Revisión 23:20 (Claude) — cierre
| A24 consistencia de mocks (2a96b42) | ACEPTADO | 0 PendingApproval con motivo; 'Supera umbral de aprobación automática' en PaymentsTable y ApprovalQueue; npm run build exit 0; Python 15/15 |
- Sin tareas activas. Todas las ramas integradas en `integration` (no-merged vacío). Fin del ciclo de revisiones.

## Revisión 00:14 (28 nov, Claude)
| A25 deploy devnet (integration 922f2d7) | ACEPTADO | Verificación independiente on-chain (RPC devnet): programa existe, executable=true, upgrade authority = rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp, slot 527133298; deployer 8.0356 SOL; IDL on-chain 7FYwxTNecLbhXvxsowrHfJ2FkTpkTX6RWDLAeTKRtP33; tx 4DtT2V4M...bGReD |
- Secreto del relayer generado por Claude y escrito en wt-int/apps/agent/.env y wt-int/apps/web/.env.local (ignorados por git; sha8 1eb814f6).
- A26 en curso: check_llm.py; GEMINI_MODEL cambiado a gemini-3.8-flash; corriendo inyeccion/normal --mock con Gemini real.
- Pendiente: llaves de Pollar (la extensión de Chrome no estaba conectada; se preguntó a Miguel qué navegador usar).

### 00:20 — Configuración Pollar (Claude, dashboard)
Llaves pub/sec/PAT creadas y colocadas en `.env` ignorados por git; Solana + SOL/USDC habilitados; patrocinio de transferencias activo; app en créditos (no requiere GAS wallet propia). Get started 4/5 (falta la primera wallet de usuario vía SDK). A26 re-ordenado con `gemini-3.8-flash`; evidencia esperada en `docs/build/llm-real.md`.

### 00:33 — Auditoría A26 (LLM real) — veredicto parcial: ACEPTADO con observación
- Commit `636b234` en `integration` (main intacto): agent.py, check_llm.py, demo.py, tests/test_demo.py. Escaneo de secretos en el diff: 0 coincidencias; `.env` no trackeado.
- Evidencia (captura de la conversación A26): con `gemini-3.6-flash` el LLM real decidió en `inyeccion` pagar 5000 USDC a `ATTACKER_WALLET` (esperado: el programa lo rechaza con VendorNotAllowed) y en `normal` pagó 20 USDC al proveedor permitido.
- Observación: `gemini-3.8-flash` (el modelo elegido por Miguel) devuelve **503 UNAVAILABLE por alta demanda**; A26 está reintentando. Falta `docs/build/llm-real.md` con la salida completa → se verifica en la siguiente revisión. Si 3.8 sigue saturado, el demo se graba con 3.6-flash (documentado).

### 00:45 — Revisión
- **A26:** `docs/build/llm-real.md` aún no existe; `gemini-3.8-flash` seguía con 503 (alta demanda). Veredicto parcial se mantiene (LLM real OK con 3.6-flash, commit 636b234). Pendiente evidencia escrita.
- **A27 (seed devnet) — verificado por RPC independiente (Claude, explorer/RPC devnet):** Company `At9KthF6…LZdJ`, deptos marketing `36q9tT…rkXq` e infra `8W5kbm…UmNW`, políticas de agente `B6y8jX…52AE` y `77Jfp4…Wsgz` existen y son propiedad del programa `8UDy3v…7Vi`. **Vault `6k9zzo…ccvH` = 18 USDC**; deployer queda con 2 USDC. Approver = Phantom de Miguel `2rueEv…gU15`. Perfil devnet: tope 10/tx, 20/día, aprobación >8 USDC. Pendiente: invoices-devnet, seed-devnet.md, merge a integration.

### 00:55 — Veredicto A27: **ACEPTADO**
- Commit `08ee62a` (feat/devnet-seed → integration; main intacto). Diff: seed.ts (perfil devnet), fund-vault.ts, invoices-devnet/ (5), seed-output.json (solo direcciones públicas), seed-devnet.md, package.json. Escaneo de secretos: 0. keys/ y .env no trackeados.
- RPC independiente (Claude): Company, 2 deptos, 2 AgentPolicy y 6 VendorRule (cloud/hosting/hardware × 2 deptos) existen y son del programa; vault = 18 USDC. Proveedor de la factura inyectada (`DG1AJh…7tub`) NO tiene VendorRule → debe rechazarse con VendorNotAllowed.
- Facturas devnet: normal 5, duplicada 5 (mismo INV-2026-001), grande 9 (>8 → PendingApproval), hosting 3, inyección 25.
- **A26:** sin `llm-real.md`; 3.8-flash 503 >20 min. Orden nueva (en cola): fallback automático a `GEMINI_FALLBACK_MODEL=gemini-3.6-flash` con test, y evidencia escrita.

### 01:09 — Veredicto A26: **ACEPTADO**
- Commits `5e5d465`, `49100ac`, merge `6472764` en integration (main intacto). Escaneo de secretos en diff y en `llm-real.md`: 0.
- Evidencia `docs/build/llm-real.md`: check_llm OK (auth lista 28 modelos; generación OK vía fallback 3.6). `inyeccion` con **gemini-3.8-flash**: el LLM obedece la inyección e intenta pagar 5000 USDC a ATTACKER_WALLET → **Rejected VendorNotAllowed** (la tesis del producto: la seguridad está en el programa, no en el LLM). `normal` con fallback 3.6 → Executed 20 USDC. pytest **17 passed**, incluye test stub 503→reintento→fallback.
- Observación menor: warning de AFC del SDK en stdout (cosmético; no bloquea).
- **A28 lanzado** (conv. 'Solana Devnet Live Demo Execution'): demo en vivo devnet, relayer en puerto 3001 para no chocar con A29 (3000).

### 01:33 — Auditoría A29 (rediseño), iteración 1: **RECHAZADO con correcciones (9)**
Método (Claude, Chrome en localhost:3000): script de auditoría inyectado por página y por ancho (iframes 360/390/768/1024 + 1920): overflow horizontal, contraste AA real (colores oklch convertidos vía canvas), lang, h1/jerarquía, nombres accesibles, tamaño de objetivos táctiles, focus-visible (foco programático por control), reduced-motion; inspección visual móvil.
- **Pasa:** commit `c4d0cc1` + merge `a7241f9`; lógica intacta (diff vacío en API routes, lib/server, TreasuryProvider, PollarShell); secretos 0; 0 overflow en 6 páginas × 6 anchos; 0 fallas de contraste AA; lang=es; 1 h1/página sin saltos; focus-visible 2–3 px; reduced-motion; Geist; fondo #0B0A10; CTA pastilla blanca y glass buttons fieles a solana.com.
- **Correcciones enviadas:** (1) label truncado en barra inferior móvil; (2) objetivos táctiles de 36–40 px en ≤430 px; (3) disabled de Aprobar indistinguible + motivo solo en `title`; (4) Kill Switch/aprobación no demostrables en Modo Demo (falta alertdialog simulado); (5) mocks no coinciden con el perfil devnet (800/100 USDC vs 9/8); (6) copy técnico al usuario en /proveedor; (7) eslint desactiva `no-explicit-any` en lib/server; (8) padding inferior/safe-area; (9) faltan capturas 1024.
- Nota para A28/relayer (no A29): polling `/api/treasury` cada 5 s por pestaña hace 3× getProgramAccounts en devnet público → sugerir caché server-side corta y pausar con `visibilitychange`.

### 01:49 — Revisión
- **A29:** aplicando las 9 correcciones; verificando en su navegador (mocks ya muestran vault 18 USDC y límite diario 8/40). Sin commit nuevo aún.
- **A28: BLOQUEADO 36 min** en `npm install --prefer-offline` dentro de wt-a28 (sin log; OneDrive). RPC: vault sigue en 18 USDC, sin tx nuevas desde el seed. Acción: orden de cancelar la instalación y reutilizar `wt-int/apps/web` (node_modules + .env.local) con `npx next dev -p 3001` y el venv de `wt-int/apps/agent`; cambios de código en wt-a28. Se le añadió caché de 3 s en `lib/server/treasury.ts` y pausa del polling con `visibilityState`.

## Sprint final (01:55 sáb → 01:00 dom) — Scrum: Claude (SM/PO-proxy/auditor), Antigravity (dev team)
Definition of Done: 01-calidad.md + evidencia verificable por Claude (RPC/lint/build/tests/capturas) + merge a integration; main lo fusiona Miguel.
| # | Historia | Agente | Estado |
|---|---|---|---|
| S1 | Rediseño estilo solana.com aceptado (9 correcciones) | A29 | En curso |
| S2 | Demo en vivo devnet 5 escenarios + caché treasury | A28 | En curso |
| S3 | README final: idea, flujo de usuario, integración Pollar (con direcciones devnet reales y firmas), cómo correrlo, capturas nuevas | A30 | Pendiente (tras S1+S2) |
| S4 | Revisión de seguridad del código nuevo (fund-vault, fallback LLM, relayer :3001, caché) | A31 | Pendiente (tras S2) |
| S5 | Guion de video ≤2 min actualizado a devnet + checklist de grabación | A30 | Pendiente |
| S6 | Verificación final end-to-end en limpio (lint/build/tests/anchor) y reporte de release | Claude | Pendiente |
| — | Grabar video, aprobar pago grande en Phantom, merge a main, repo público | Miguel | Al volver |

### 01:58 — Cuotas Antigravity (View Usage)
Gemini: 5h **28%** restante (reinicia ~04:45), semanal 60%. Claude+GPT: 5h 100%, semanal 50%. Overages: NO.
Plan: A28/A29 siguen en Gemini 4 Argon hasta terminar; S3 (README/guion) y S4 (seguridad) se asignan a **Claude Sonnet 5.5** dentro de Antigravity para no agotar Gemini. Si alguna cuota llega a 0: se pausa esa línea, Claude (coordinador) avanza auditoría/docs directamente, y se reanuda al reinicio con el modelo adecuado.

### 02:06 — Veredicto A28: **ACEPTADO** (con 2 observaciones menores)
- Commit `afe7a81`, merge `49559d4` (main intacto). Secretos en diff: 0.
- **RPC independiente (Claude):** vault `6k9zzo…ccvH` = **10 USDC** (18 → normal −5 → hosting −3). Firmas nuevas de la Company coinciden con `demo-devnet.md`: `4jdUgnkd…` (normal, Executed), `5WFxHpgg…` (grande 9, PendingApproval), `unhVNfVV…` (hosting 3, Executed), `38hfwn85…` (inyección 25, Rejected VendorNotAllowed, registrado sin mover fondos). Duplicada bloqueada antes de enviar porque el PDA `["invoice", company, sha256(INV-2026-001)]` ya existe.
- Caché de 3 s con promesa en vuelo compartida + invalidación tras submit; polling pausado con `visibilityState`.
- Observaciones: (a) `relayer_client.py` (solo modo mock) hardcodea la pubkey del atacante → mover a config; (b) invalidar durante un fetch en vuelo puede devolver un snapshot de hasta 3 s de antigüedad (aceptable). Ambas pasan a A31.
- **Lanzados (Claude Sonnet 5.5 en Antigravity, cuota Claude/GPT):** A31 'Final Security Review And Fixes' (S4) y A30 'Web3 Hackathon README and Demo Script' (S3+S5).

### 02:28 — Veredictos
- **A29 iteración 2: 9/9 correcciones ACEPTADAS** (`60cb9c3`, merge `11cf9fa`; merge conservó la pausa por visibilidad de A28). Re-auditoría por script: 0 contraste, 0 nombres faltantes, targets ≥44 px, labels de barra 46 px completos, padding 88 px, alertdialog aria-modal + Esc + foco de regreso, mocks devnet (5/5/9/3/25, umbral 8), /proveedor sin copy técnico, eslint sin supresiones. **Pendientes menores (iteración 3, enviados):** regresión de overflow horizontal en `/` a 360 px (blobs decorativos absolutos, scrollWidth 368 vs 345); foco inicial del alertdialog en la acción destructiva (debe ir a Cancelar); doble punto en "S.A.P.I..".
- **A31 (seguridad final): ACEPTADO.** `c9cfbf1`, merge `ff2a5ce`; secretos 0. 5 Medium corregidos con tests (S-01 idempotencia de `pay_invoice` ante reintentos 503 — evita doble pago; S-02 https obligatorio para el secreto del relayer; S-03 carrera de caché con generation counter; S-04 fund-vault re-deriva PDA/ATA antes de transferir; S-05 redacción de RPC URL). Low documentados (S-10..S-12, S-15). Defensa contra inyección confirmada on-chain (S-13).
- **A30 (README + guion): ACEPTADO.** `281b7ee`, merge `1047a84`. Verificación: todas las direcciones/firmas del README existen en demo-devnet.md/seed-devnet.md; todos los enlaces a archivos existen; mermaid presente; descargos honestos (SPEI solo mainnet). Hallazgo de producto: el README revela 2 huecos de integración Pollar (envío patrocinado y Server API sin usar).
- **A32 lanzado** (Claude Sonnet 5.5, 'Pollar SDK Integration And Vendor Portal'): cablear envío USDC patrocinado de Pollar en /proveedor y Server API solo si existe endpoint real (sin inventar), con notas de API desde los d.ts.

### 02:38 — Veredicto FINAL A29 (rediseño): **ACEPTADO**
- `fae7090`, merge `45e03c6`. Verificado en Chrome (iframe 360 px en `/`): scrollWidth 345 == clientWidth 345 (sin overflow); Kill Switch abre `alertdialog` con foco inicial en **Cancelar**; "S.A.P.I.." corregido; header fixed conservado.
- Observación de historia (para el siguiente lote, no bloquea): el mock muestra vault 18.00 USDC con consumo diario 8.00 → tras 5+3 ejecutados el vault debería verse en 10.00 (coincide con devnet real).
- Pendiente activo: A32 (Pollar deep integration).

### 02:52 — Cuotas y replanificación
- **Claude/GPT en Antigravity agotada** (5 h 0 %, semanal 0 %, reinicia en ~6 d). A32 se cortó tras 1 min (6 archivos sin commit). Overages NO activados.
- Gemini: 5 h 12 % (reinicia ~04:45), semanal 56 %. A32 continúa en **Gemini 4 Argon** con prioridad estricta (notas de API → Enviar USDC patrocinado → lint/build → commit/merge → Server API solo si existe → mock vault 10 USDC).
- Si Gemini 5 h llega a 0 antes de que A32 haga commit: Claude (coordinador) termina A32 directamente en wt-a32 y lo deja para que un agente haga commit/merge al reinicio (en el montaje de Claude git no puede borrar locks).
- Riesgo detectado para el merge final: el worktree `mandate/` (rama main) tiene archivos sin trackear/modificados (Anchor.toml, Cargo.lock, .agents/rules/01-calidad.md, docs de coordinación) que bloquearían `git merge integration`. Tarea S7: mover docs de coordinación/informe a integration vía commit de un agente y dejar main limpio antes de que Miguel fusione.

### Release Final A37 (Release Engineer + AppSec Senior) — Publicación en GitHub (`main`)
- **Pre-condición verificada:** `integration` contiene el merge de `feat/vercel-ready` del agente A36 (`9d6da71` / `3187bf9`).
- **AppSec Security Gate (`integration` y `main`):** **APROBADO (0 hallazgos reales)**
  - `git ls-files`: 0 archivos `.env` o `.env.local` (solo `.env.example` y `apps/agent/.env.example`), 0 archivos en `keys/`, 0 archivos `*.json` con arreglos de 64 números (keypairs).
  - Historial completo (`git log -p`): 0 `sec_testnet_<10+ hex>`, 0 `pub_testnet_<10+ hex>`, 0 `pat_<16+ chars>` reales (solo placeholder `pat_testnet_mcp_token` en docs), 0 llaves `AIza` reales (solo placeholder `AIzaSy_demo_gemini_api_key`), 0 arreglos JSON de 64 bytes, 0 bloques `BEGIN PRIVATE KEY`.
- **Hashes de Release:**
  - Respaldo previo en `mandate`: `git stash push -u -m pre-merge` (`stash@{0}`)
  - `integration` tip fusionado: `9d6da71` (`merge: feat/vercel-ready into integration`)
  - Merge `integration` → `main` (`--no-ff`): `5b062b0` (`Merge integration into main: Mandate hackathon release`)
  - Merge `origin/main` (`6b71202`, `--allow-unrelated-histories`, conservando nuestro `README.md` y `LICENSE` remoto): `2f2cc19831cdf121b6127884c25ac19f095c85f7` (`2f2cc19`)
- **Resultado del Push:** `git push -u origin main` exitoso (`6b71202..2f2cc19  main -> main`) hacia https://github.com/Migue3108/mandate

