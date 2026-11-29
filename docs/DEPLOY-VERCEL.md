# Guía de Despliegue en Vercel — Mandate (`apps/web`)

Este documento detalla cómo desplegar el panel web del CFO, el portal de proveedores y los endpoints serverless del relayer de **Mandate** en **Vercel** (Next.js 16 App Router), manteniendo el principio de mínimo privilegio en Solana Devnet.

---

## 1. Configuración del Proyecto en Vercel

Al importar el repositorio en Vercel (`New Project`):

| Parámetro | Valor requerido | Notas |
| :--- | :--- | :--- |
| **Framework Preset** | `Next.js` | Detectado automáticamente |
| **Root Directory** | `apps/web` | **Obligatorio** (monorepo npm workspaces) |
| **Build Command** | `npm run build` (ejecuta `next build --webpack`) | Empaqueta el IDL estático desde `apps/web/lib/idl/mandate.json` |
| **Install Command** | `npm install` | Vercel instala desde el workspace raíz automáticamente |
| **Output Directory** | `.next` (por defecto) | No modificar |
| **Node.js Version** | `20.x` o `22.x` | Compatible con `@solana/web3.js` y `@coral-xyz/anchor` |

> **Empaquetado Serverless sin acceso a disco externo:**
> - El IDL de Anchor está incluido estáticamente en `apps/web/lib/idl/mandate.json` e importado por `apps/web/lib/idl/index.ts`. Ninguna ruta serverless lee `packages/sdk/src/mandate.json` ni usa `fs.readFileSync` fuera de `apps/web` en runtime.
> - La llave del relayer se inyecta mediante la variable de entorno `RELAYER_SECRET_KEY` (prioritaria sobre `RELAYER_KEYPAIR_PATH`).

---

## 2. Principio de Mínimo Privilegio: Keypair Dedicado del Relayer

Nunca subas la llave del `deployer` (`rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp`) a Vercel, ya que esa llave es la **Upgrade Authority** del programa Anchor y el `admin` de la cuenta `Company`.

Se ha generado y fondeado en Devnet un keypair **exclusivo para el relayer**:

- **Archivo local (gitignored):** `keys/relayer-vercel.json`
- **Public Key (`feePayer` / `payer`):** `2zws78oujVSGDSMwW9oeRQUpx2t9maDLw8RMJWB6iZ3q`
- **Rol on-chain:** Únicamente paga el gas (`feePayer`) y la renta de creación de cuentas (`PaymentRequest` y ATAs idempotentes de proveedores). **No tiene autoridad** sobre el `vault` de USDC, ni puede aprobar pagos, pausar la empresa ni actualizar el programa.

Para obtener el valor a pegar en `RELAYER_SECRET_KEY` en Vercel (sin imprimirlo en logs compartidos), copia el contenido de `keys/relayer-vercel.json` (arreglo JSON de 64 enteros `[...]`) o conviértelo a Base58; ambos formatos son soportados por `parseRelayerSecretKey()`.

---

## 3. Variables de Entorno en Vercel (`Settings → Environment Variables`)

Configura las siguientes variables para los entornos **Production**, **Preview** y **Development**:

### A. Variables Públicas (`NEXT_PUBLIC_*` — expuestas al cliente)

| Variable | Valor en Devnet | Descripción |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_POLLAR_API_KEY` | `pub_testnet_...` | Public API Key de Pollar (`@pollar/react`). Habilita el modal de login y conexión con wallets (Phantom, Solflare, etc.). |
| `NEXT_PUBLIC_SOLANA_RPC` | `https://api.devnet.solana.com` *(o RPC dedicado)* | Endpoint RPC usado por el cliente para lecturas auxiliares y explorador. |
| `NEXT_PUBLIC_MANDATE_PROGRAM_ID` | `8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi` | Program ID del contrato Mandate en Solana Devnet. |
| `NEXT_PUBLIC_USDC_MINT` | `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` | Mint de USDC en Solana Devnet. |
| `NEXT_PUBLIC_COMPANY_NAME` | `Mandate Tech S.A.P.I.` | Nombre de la empresa mostrado en el encabezado del dashboard. |

### B. Variables Exclusivas del Servidor (Route Handlers `/api/*` — NUNCA prefijar con `NEXT_PUBLIC_`)

| Variable | Valor / Formato | Descripción |
| :--- | :--- | :--- |
| `RELAYER_SECRET_KEY` | `[12,34,...]` (JSON 64 bytes) o Base58 | **Obligatorio en Vercel.** Llave privada del relayer dedicado (`2zws78oujVSGDSMwW9oeRQUpx2t9maDLw8RMJWB6iZ3q`). Tiene prioridad sobre `RELAYER_KEYPAIR_PATH`. |
| `RELAYER_SHARED_SECRET` | `<hex-32-bytes>` | Secreto compartido para autenticar `POST /api/payments/build` y `POST /api/payments/submit` mediante el header `x-mandate-agent-key` (comparación en tiempo constante SHA-256). |
| `POLLAR_SECRET_KEY` | `sec_testnet_...` | Secret Key de servidor de Pollar para `/api/pollar/wallet-status`. |
| `COMPANY_ADMIN_PUBKEY` | `rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp` | Pubkey del admin con la que se deriva el PDA determinista `["company", admin]`. |
| `SOLANA_RPC_URL` | `https://devnet.helius-rpc.com/?api-key=...` *(o `https://api.devnet.solana.com`)* | RPC utilizado por los endpoints `/api/treasury`, `/api/cfo/*` y `/api/payments/*`. |
| `USDC_MINT` | `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` | Mint de USDC validado por el relayer al construir y verificar ATAs. |
| `DEPARTMENT_NAMES` | `marketing,infra` | Lista de departamentos separados por coma donde el relayer busca la política (`AgentPolicy`) del agente. |

---

## 4. Configuración del Dashboard de Pollar (Allowed Origins / Redirect URIs)

Para que el modal de login de Pollar (`@pollar/react`) y la autenticación SIWS con Phantom funcionen en el dominio desplegado:

1. Ingresa al **Dashboard de Pollar** y selecciona la aplicación de **Mandate** (asociada a `NEXT_PUBLIC_POLLAR_API_KEY`).
2. En la sección **Allowed Origins** (y **Redirect URIs** / **CORS Origins**):
   - Agrega el dominio de producción de Vercel:
     - `https://<tu-proyecto>.vercel.app`
   - Si utilizas despliegues de Preview por rama/PR, agrega el comodín o dominio de preview:
     - `https://*.vercel.app`
   - Mantén `http://localhost:3000` para pruebas locales.
3. Guarda los cambios. Sin este paso, Pollar rechazará la inicialización del iframe/modal o el callback de conexión en producción por política de origen cruzado.

---

## 5. RPC de Solana Recomendado para Producción / Demo

El endpoint público `https://api.devnet.solana.com` aplica límites estrictos de tasa (*rate limiting* por IP compartida en funciones serverless de Vercel, especialmente en llamadas `getProgramAccounts` de `/api/treasury`).

- **Mitigación integrada en Mandate:** `apps/web/lib/server/treasury.ts` incluye un caché en memoria con guardia de generación (`TREASURY_CACHE_TTL_MS = 3000`) y filtros `memcmp` por `Company` para minimizar llamadas RPC.
- **Recomendación para Vercel:** Configura `SOLANA_RPC_URL` (y opcionalmente `NEXT_PUBLIC_SOLANA_RPC`) con un proveedor RPC dedicado en Devnet (plan gratuito):
  - **Helius Devnet:** `https://devnet.helius-rpc.com/?api-key=<TU_API_KEY>`
  - **QuickNode / Alchemy Solana Devnet**

---

## 6. Cómo Apuntar el Agente Python (`apps/agent`) al Relayer en Vercel

El agente autónomo en Python (`apps/agent/demo.py` / `apps/agent/agent.py`) firma localmente con su propio keypair (`keys/agent-marketing.json` o `keys/agent-infra.json`) y se comunica con el relayer vía HTTPS.

Para ejecutar las 5 escenas del demo contra el despliegue en Vercel:

1. Asegúrate de que `RELAYER_SHARED_SECRET` en tu `.env` local coincida exactamente con el configurado en Vercel.
2. Apunta `RELAYER_URL` al dominio HTTPS de Vercel (sin barra final):

```powershell
# PowerShell
$env:RELAYER_URL = "https://<tu-proyecto>.vercel.app"
$env:MANDATE_INVOICES_DIR = "apps/agent/invoices-devnet"
python apps/agent/demo.py
```

```bash
# Bash / Linux / macOS
RELAYER_URL="https://<tu-proyecto>.vercel.app" \
MANDATE_INVOICES_DIR="apps/agent/invoices-devnet" \
python apps/agent/demo.py
```

### Flujo de Verificación Post-Despliegue

1. **Snapshot de Tesorería:** `GET https://<tu-proyecto>.vercel.app/api/treasury` debe devolver HTTP `200` con `"mode": "onchain"`, `"company": "6c7de3D633362223p1439v47B5vC1x9A8C6D6E8F..."` y la lista de pagos de Devnet.
2. **Modal de Pollar:** Abrir `https://<tu-proyecto>.vercel.app/aprobar` y hacer clic en **Conectar wallet**; debe abrirse el modal de Pollar centrado con estilos cargados (`@pollar/react/styles.css`).
3. **Aprobación Gasless del CFO (`/api/cfo/build` y `/api/cfo/submit`):** El CFO firma parcialmente con Phantom y el relayer (`2zws78oujVSGDSMwW9oeRQUpx2t9maDLw8RMJWB6iZ3q`) valida que `feePayer == relayer.publicKey`, co-firma y envía la transacción a Devnet.
