# Mandate — reglas del proyecto (léelas siempre antes de actuar)

## Qué es
Mandate: tesorería on-chain en Solana para agentes de IA de una empresa. El dinero vive en un
programa Anchor (vault USDC con owner PDA). El agente de IA solo tiene una llave registrada en
`AgentPolicy` y NUNCA tiene USDC. Hackathon: entrega domingo 29 nov 2026 01:00 (CDMX).
Plan completo: https://claude.ai/artifact/Nh8hR8ZWeFtuZNMSBSYEsc

## Estructura (monorepo, npm workspaces)
- programs/mandate  -> Rust/Anchor, Solana devnet (dueño: Integrante 2)
- apps/web          -> Next.js + Tailwind + @pollar/react; API routes de relayer en app/api (dueño: Integrante 3)
- apps/agent        -> Python 3.11, agente de IA + demo.py (dueño: Miguel)
- packages/sdk      -> IDL + helpers de PDAs en TypeScript (lo genera on-chain)
- scripts/, docs/

## Stack y datos fijos (no inventes otros)
- Red: Solana devnet. USDC devnet (Circle) mint: 4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU
- Pollar SDK: @pollar/core, @pollar/react, @pollar/solana-wallet-standard-adapter (v0.12.x). Llave pública `pub_testnet_...` en el front.
- Pollar Server API: https://server.api.pollar.xyz/v3, header `x-pollar-api-key: sec_testnet_...` SOLO en servidor.
- Pollar MCP: https://mcp.api.pollar.xyz/mcp, `Authorization: Bearer pat_...` (solo lectura).
- Docs locales de Pollar: ../pollar-docs/docs/(latest)  y SDK: ../pollar  (consúltalos antes de suponer una API).

## Hechos de Pollar que NO se pueden ignorar
- Una wallet de Pollar con login por correo en Solana NO firma instrucciones de programas propios
  (solo sendPayment, swap, earn). Para firmar instrucciones del programa: Phantom vía SIWS y
  `pollar.signSolanaTransaction(base64)`.
- Los fees patrocinados de Pollar cubren transferencias de tokens, no llamadas a nuestro programa:
  el relayer (API route) es el fee payer.
- Rampas a Solana (MXN/SPEI) solo en mainnet: en devnet solo se muestra la cotización.
- Webhooks de Pollar no existen todavía.

## Flujo de pago del agente
1. Agente -> POST /api/payments/build {agent, invoice_id, vendor, amount} -> tx base64 sin firmar
2. Agente firma con su keypair (Python `solders`)
3. Agente -> POST /api/payments/submit -> el relayer agrega firma de fee payer y envía
El programa decide: Executed, Rejected (con motivo, NO revierte) o PendingApproval (CFO aprueba con Phantom).
Doble pago imposible: PaymentRequest PDA = ["invoice", company, sha256(invoice_id)].

## Reglas duras para el agente de código
- NUNCA escribas, imprimas ni subas llaves, `sec_`, `pat_`, keypairs ni `.env`. Usa `.env.example`.
- NO modifiques `programs/` salvo que la tarea lo pida explícitamente.
- Trabaja en una rama `feat/<area>-<tema>`; nunca en `main`.
- Cambios pequeños y verificables. Al terminar: corre build/tests del área y resume qué cambió.
- Si una API de Pollar o Solana no está en los docs locales, dilo; no la inventes.
- Textos de UI en español. Código y nombres en inglés.
