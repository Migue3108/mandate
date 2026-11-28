# Mandate

Tesorería on-chain en **Solana** (`devnet`) para agentes de IA empresariales. El dinero de la empresa vive en un programa **Anchor** (vault de USDC con owner PDA), mientras que el agente de IA solo posee una llave registrada en `AgentPolicy` y **nunca tiene USDC** bajo su custodia directa.

---

## Problema

Dar a un agente de IA una wallet con fondos propios —o acceso irrestricto a cuentas corporativas— expone la tesorería de la empresa a riesgos críticos:

- **Falta de límites programables:** un agente puede gastar por encima del presupuesto diario o por transacción.
- **Vulnerabilidad ante *prompt injection*:** si una factura maliciosa manipula al modelo de lenguaje para redirigir fondos o inflar montos, una wallet tradicional ejecuta la transferencia sin controles adicionales.
- **Pagos duplicados:** sin trazabilidad determinista por factura, un reintento o envío repetido puede pagar dos veces la misma obligación.
- **Fricción operativa:** delegar pagos completamente manuales frena la automatización, pero ceder llaves con saldo elimina la supervisión del CFO.

---

## Solución

**Mandate** separa la **capacidad de solicitar pagos** (agente de IA) de la **custodia del capital y la aplicación de reglas** (programa on-chain en Solana):

- **Custodia en vault PDA:** el USDC devnet de Circle (`4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`) reside en un vault controlado por una PDA del programa Anchor `programs/mandate`.
- **Políticas en `AgentPolicy`:** el agente de IA solo cuenta con una llave firmante registrada en `AgentPolicy`, sin saldo en USDC.
- **Evaluación determinista on-chain:** cada intento de pago es evaluado por el programa, que resuelve uno de tres estados:
  - `Executed`: cumple las políticas y se ejecuta el pago desde el vault.
  - `Rejected`: incumple alguna regla (por ejemplo, proveedor no permitido, exceso de límite, fuera de horario, pausa/kill-switch o presupuesto insuficiente) y registra el motivo **sin revertir** la transacción para dejar evidencia auditada.
  - `PendingApproval`: supera el umbral automático y queda pendiente de aprobación explícita del CFO con Phantom.
- **Protección contra doble pago:** cada factura genera una `PaymentRequest` PDA determinista con semillas `["invoice", company, sha256(invoice_id)]`, haciendo imposible pagar dos veces el mismo `invoice_id`.

---

## Flujo del usuario (CFO, agente, proveedor)

### 1. CFO (Dirección Financiera)
1. Inicia sesión en el panel web (`apps/web`, Next.js + `@pollar/react`) conectando su wallet **Phantom** mediante **Sign In With Solana (SIWS)** a través de `@pollar/solana-wallet-standard-adapter`.
2. Configura reglas de tesorería, presupuestos por departamento, proveedores permitidos y controles de emergencia (*kill-switch*).
3. Cuando un pago cae en estado `PendingApproval`, el CFO revisa la solicitud y firma la instrucción del programa Anchor con Phantom mediante `pollar.signSolanaTransaction(base64)`.
4. Opcionalmente consulta cotizaciones de fondeo o retiro fiat en `<RampWidget>` (`openRampModal()`).

### 2. Agente de IA (Python 3.11)
1. Lee la factura y consulta saldos en modo de solo lectura a través de **Pollar MCP** (`https://mcp.api.pollar.xyz/mcp`, herramienta `get_wallet_balances`).
2. Solicita al relayer la construcción de la transacción sin firmar:
   ```text
   POST /api/payments/build  {agent, invoice_id, vendor, amount}  ->  tx base64 sin firmar
   ```
3. Firma la transacción localmente con su keypair de agente usando `solders` en Python (sin custodiar USDC).
4. Envía la transacción firmada al relayer:
   ```text
   POST /api/payments/submit  ->  el relayer agrega firma de fee payer y envía a Solana devnet
   ```
5. Recibe la resolución del programa Anchor: `Executed`, `Rejected` (con motivo) o `PendingApproval`.

### 3. Proveedor
1. Está registrado como destinatario autorizado en la política correspondiente de la empresa.
2. Recibe los pagos en USDC (`devnet`) directamente desde el vault cuando el programa emite `Executed` (o tras la aprobación del CFO en `PendingApproval`).
3. Para experiencias de onboarding, consulta o transferencias directas de usuario en la plataforma web, puede autenticarse por correo electrónico mediante Pollar y operar transferencias patrocinadas con `sendPayment`.

---

## Cómo se integra Pollar

Mandate utiliza los paquetes del SDK de Pollar v0.12.x (`@pollar/core`, `@pollar/react`, `@pollar/solana-wallet-standard-adapter`), la Server API v3 y el MCP Gateway:

| Capacidad | Paquete / Endpoint | Detalle de integración |
|---|---|---|
| **Login por correo (OTP)** | `@pollar/core` / `@pollar/react` (`<PollarProvider>`, `usePollar()`) | `pollar.login({ provider: 'email', email })` o el flujo paso a paso (`beginEmailLogin`, `sendEmailCode`, `verifyEmailCode`) con llave pública `pub_testnet_...` en el frontend. |
| **Login y firma del CFO con Phantom (SIWS)** | `@pollar/solana-wallet-standard-adapter` (`solanaWalletStandardAdapters()`) | Registra wallets compatibles con Wallet Standard en `walletAdapters`. Autentica vía SIWS y firma instrucciones del programa Anchor con `pollar.signSolanaTransaction(base64)`. |
| **`sendPayment` con fee patrocinado** | `@pollar/core` / `@pollar/react` (`sendPayment`) | `pollar.sendPayment({ chain: 'SOLANA', destination, amount, mint })` usando unidades base enteras (6 decimales para USDC). Cuando el token tiene patrocinio activo en el dashboard de Pollar, la **GAS wallet** de la app actúa como `fee payer` y crea la cuenta asociada de token (ATA) del receptor. |
| **MCP de saldo (solo lectura)** | `https://mcp.api.pollar.xyz/mcp` (Streamable HTTP) | Autenticación mediante `Authorization: Bearer pat_...`. El agente invoca la herramienta de lectura `get_wallet_balances` (scope `wallets:read`). |
| **`RampWidget` y Server API v3** | `@pollar/react` (`<RampWidget>` / `openRampModal()`) y `https://server.api.pollar.xyz/v3` | Widget preconstruido sobre la API v3 de rampas. En servidor, los endpoints `/v3` utilizan el header `x-pollar-api-key: sec_testnet_...` (nunca expuesto en el cliente). |

### Qué solo funciona en mainnet (transparencia técnica)

- **Rampas fiat MXN/SPEI:** en entorno `devnet` (Test mode) **solo se muestra la cotización**; la ejecución real de rampa MXN/SPEI requiere entorno `mainnet` (Live).
- **Bridge USDC (Circle CCTP):** funciona únicamente en `mainnet` (Live). En Test mode (`devnet`), `getBridgeConfig()` responde `available: false` con `reason: 'mainnet_only'`.
- **Swaps en Solana (Jupiter / Titan):** disponibles únicamente en aplicaciones Live (`mainnet-beta`), ya que los agregadores no cuentan con liquidez en `devnet`.
- **Webhooks de Pollar:** aún no están disponibles en producción (`upcoming` en la documentación de Pollar), por lo que el seguimiento de estado no depende de webhooks entrantes.

---

## Limitaciones en devnet

1. **Rampa MXN/SPEI y bridge solo funcionan en mainnet:** en `devnet` únicamente se consulta/muestra la cotización de rampa; tanto la ejecución real de rampas MXN/SPEI como el bridge entre cadenas vía Circle CCTP están disponibles solo en `mainnet`.
2. **La wallet de correo de Pollar en Solana no firma instrucciones de programas propios:** una wallet de Pollar creada por login con correo en Solana únicamente firma `sendPayment`, `swap` y `earn`. Por eso, el CFO firma las instrucciones de nuestro programa Anchor conectando **Phantom** mediante **SIWS** (`@pollar/solana-wallet-standard-adapter`) y ejecutando `pollar.signSolanaTransaction(base64)`.
3. **El relayer paga el fee de las llamadas al programa Anchor:** los fees patrocinados de Pollar (GAS wallet) cubren transferencias de tokens mediante `sendPayment`, no invocaciones a nuestro programa Anchor personalizado. Por esta razón, el relayer en las API routes de Next.js (`apps/web/app/api`) actúa como `fee payer` para las transacciones enviadas al programa `programs/mandate`.

---

## Arquitectura

```mermaid
flowchart TB
    subgraph Web["apps/web (Next.js + Tailwind + @pollar/react)"]
        CFO["CFO (Phantom vía SIWS)"]
        EmailUser["Usuario / Proveedor (Login por correo OTP)"]
        RampUI["RampWidget / openRampModal()"]
        Relayer["Relayer API Routes (app/api) — Fee Payer"]
    end

    subgraph Agent["apps/agent (Python 3.11 + solders)"]
        AIAgent["Agente IA + demo.py"]
    end

    subgraph Pollar["Servicios Pollar (v0.12.x / v3 / MCP)"]
        PollarSDK["Pollar SDK & Server API v3 (pub_testnet_ / sec_testnet_)"]
        PollarMCP["Pollar MCP Gateway (mcp.api.pollar.xyz/mcp, Bearer pat_)"]
        PollarGas["Pollar GAS Wallet (patrocina sendPayment)"]
    end

    subgraph Solana["Solana Devnet"]
        Program["Programa Anchor (programs/mandate)"]
        Vault["Vault USDC PDA (Mint Circle Devnet)"]
        Policy["AgentPolicy PDA"]
        ReqPDA["PaymentRequest PDA (invoice, company, sha256(invoice_id))"]
        Vendor["Wallet del Proveedor"]
    end

    AIAgent -->|"Consulta saldo (solo lectura: get_wallet_balances)"| PollarMCP
    AIAgent -->|"1. POST /api/payments/build"| Relayer
    Relayer -->|"tx base64 sin firmar"| AIAgent
    AIAgent -->|"2. Firma con keypair (solders) y 3. POST /api/payments/submit"| Relayer
    Relayer -->|"Agrega firma fee payer y envía"| Program

    CFO -->|"Firma instrucciones vía pollar.signSolanaTransaction(base64)"| Relayer
    CFO -->|"Cotización devnet / flujo mainnet"| RampUI
    RampUI --> PollarSDK
    EmailUser -->|"Login OTP / sendPayment"| PollarSDK
    PollarSDK --> PollarGas

    Program --- Policy
    Program --- ReqPDA
    Program -->|"Executed: transfiere USDC"| Vault
    Vault -->|"USDC devnet"| Vendor
    PollarGas -.->|"Fee patrocinado solo para sendPayment"| Vendor
```

---

## Cómo correrlo

### Estructura del monorepo (npm workspaces)

De acuerdo con [`.agents/rules/00-mandate.md`](.agents/rules/00-mandate.md):

- `programs/mandate`: Programa en Rust/Anchor desplegado en Solana devnet.
- `apps/web`: Aplicación web en Next.js + Tailwind + `@pollar/react` y API routes del relayer en `app/api`.
- `apps/agent`: Agente de IA en Python 3.11 + `demo.py`.
- `packages/sdk`: IDL y helpers de PDAs en TypeScript.
- `scripts/`, `docs/`: Scripts de apoyo y documentación de coordinación.

### Datos fijos de entorno

- **Red:** Solana `devnet`
- **Mint USDC devnet (Circle):** `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`
- **Pollar Server API:** `https://server.api.pollar.xyz/v3` (autenticación con header `x-pollar-api-key: sec_testnet_...` **solo en servidor**)
- **Pollar MCP:** `https://mcp.api.pollar.xyz/mcp` (autenticación con `Authorization: Bearer pat_...`, solo lectura)

### Variables de entorno (`.env.example`)

Nunca subas ni escribas llaves reales (`sec_`, `pat_`, keypairs ni `.env`). Toma como plantilla [`.env.example`](.env.example):

```env
# Web (público)
NEXT_PUBLIC_POLLAR_API_KEY=pub_testnet_
NEXT_PUBLIC_SOLANA_RPC=https://api.devnet.solana.com
NEXT_PUBLIC_MANDATE_PROGRAM_ID=
# Relayer (solo servidor)
POLLAR_SECRET_KEY=sec_testnet_
RELAYER_KEYPAIR_PATH=keys/relayer.json
# Agente (Python)
RELAYER_URL=http://localhost:3000
AGENT_KEYPAIR_PATH=keys/agent.json
POLLAR_PAT=pat_
POLLAR_MCP_URL=https://mcp.api.pollar.xyz/mcp
GEMINI_API_KEY=
```

### Arranque de servicios

> **Nota:** Esta rama contiene únicamente la documentación raíz del proyecto. Los archivos de cada módulo se integran de forma independiente en el monorepo, por lo que los comandos exactos de instalación y ejecución se completarán al unificar los workspaces:

- **Frontend y Relayer (`apps/web`):** `TODO` — agregar comandos de instalación y arranque de Next.js cuando `apps/web` esté integrado en el monorepo.
- **Agente en Python (`apps/agent`):** `TODO` — agregar comandos de entorno virtual Python 3.11 y ejecución de `demo.py` cuando `apps/agent` esté integrado en el monorepo.
- **Programa Anchor y SDK (`programs/mandate`, `packages/sdk`):** `TODO` — agregar comandos de compilación, pruebas y despliegue cuando el IDL y el Program ID estén publicados.

---

## Program ID

- **Solana Devnet Program ID:** `TODO: insertar Program ID desplegado en devnet (y reflejarlo en NEXT_PUBLIC_MANDATE_PROGRAM_ID)`

---

## Video

- **Demo en video:** `TODO: agregar enlace al video de demostración`
