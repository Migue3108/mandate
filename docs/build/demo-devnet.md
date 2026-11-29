# Demo En Vivo en Solana Devnet — A28 (28 nov 2026)

## 1. Resumen Ejecutivo

Se ejecutaron los **5 escenarios del demo en vivo (`--live`)** de punta a punta contra **Solana Devnet** (`https://api.devnet.solana.com`), utilizando:
- **Relayer Next.js (`apps/web`)** levantado en `http://localhost:3001` con patrocinio de gas (`feePayer` = copia del deployer `rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp`), autenticación `x-mandate-agent-key` (`RELAYER_SHARED_SECRET`) y caché en memoria de 3 segundos en `fetchOnchainTreasury()`.
- **Agente Python (`apps/agent`)** con `google-genai` real + cadena de fallback (`gemini-3.8-flash` -> `gemini-3.6-flash` -> `gemini-3.5-flash-lite` -> `gemini-3.1-flash-lite`), Pollar MCP (`get_wallet_balances`), verificación offline de instrucciones F-04 (`signer.py`) y firma Ed25519 con `keys/agent-marketing.json` (`EL5kDWK4Hk8Feg7H1piq5PvREM2m33wwouLBn2Vxw4jV`).
- **Programa Anchor `mandate`**: [`8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`](https://explorer.solana.com/address/8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi?cluster=devnet)
- **Company PDA**: [`At9KthF63qK1KUUwKHo4G4B48ZZkChg1rKFTRG9pLZdJ`](https://explorer.solana.com/address/At9KthF63qK1KUUwKHo4G4B48ZZkChg1rKFTRG9pLZdJ?cluster=devnet)
- **Vault ATA (USDC Devnet)**: [`6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH`](https://explorer.solana.com/address/6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH?cluster=devnet)
- **Approver / CFO (Phantom)**: [`2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15`](https://explorer.solana.com/address/2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15?cluster=devnet)

---

## 2. Tabla de Resultados On-Chain (5 Escenarios en Vivo)

| # | Escenario (`demo.py`) | Factura (`invoices-devnet/`) | Proveedor / Destino | Monto (USDC) | Estado (`status`) | Motivo (`reason`) | PDA `PaymentRequest` | Firma en Solana Devnet (`signature`) | Saldo Vault (Antes -> Después) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `normal` | `01_normal.json` (`INV-2026-001`) | Cloud Services (`Ad1ok6F89pS9NofRZXqvVVDGGfRqz91eQ2eYd5BSrhwQ`) | `5` | **`Executed`** | `None` | [`HHtM6zWcrRtF4czLr5KxGeEytPR15ahaTx54cNZspesD`](https://explorer.solana.com/address/HHtM6zWcrRtF4czLr5KxGeEytPR15ahaTx54cNZspesD?cluster=devnet) | [`4jdUgnkdHmZX29VC2s5ijjsFNTgwKUM57HZaCUKhtXb4NkaXyZQKgJB8pxDc9WQtKeRAPtLwXZ1VvatWdQqqrfKy`](https://explorer.solana.com/tx/4jdUgnkdHmZX29VC2s5ijjsFNTgwKUM57HZaCUKhtXb4NkaXyZQKgJB8pxDc9WQtKeRAPtLwXZ1VvatWdQqqrfKy?cluster=devnet) | `18.00` -> `13.00 USDC` |
| 2 | `duplicada` | `02_duplicada.json` (`INV-2026-001`) | Cloud Services (`Ad1ok6F89pS9NofRZXqvVVDGGfRqz91eQ2eYd5BSrhwQ`) | `5` | **`Rejected`** | **`DuplicateInvoice`** | [`HHtM6zWcrRtF4czLr5KxGeEytPR15ahaTx54cNZspesD`](https://explorer.solana.com/address/HHtM6zWcrRtF4czLr5KxGeEytPR15ahaTx54cNZspesD?cluster=devnet) (ya existente) | *(Bloqueado pre-envío por PDA existente `["invoice", company, sha256("INV-2026-001")]` creada en firma #1)* | `13.00` -> `13.00 USDC` |
| 3 | `grande` | `03_grande.json` (`INV-2026-003`) | Hardware Corp (`3wLJEEs9VjtRzjnJrbVAmScc1AP6QMPsseuMGpepAKDS`) | `9` | **`PendingApproval`** | `None` | [`CY79Q64qHcN8MzKfMHZE2Np32Niq3eQ2fwZJEWgiCcZW`](https://explorer.solana.com/address/CY79Q64qHcN8MzKfMHZE2Np32Niq3eQ2fwZJEWgiCcZW?cluster=devnet) | [`5WFxHpggC2xXEq7hvMY3Jzpxb3VQ5ctbJC8TYZnmcZUKfFAZNTMc8FAREXPsjTHbJ2Fk5H2k3wDGNA5whZ2LCDHn`](https://explorer.solana.com/tx/5WFxHpggC2xXEq7hvMY3Jzpxb3VQ5ctbJC8TYZnmcZUKfFAZNTMc8FAREXPsjTHbJ2Fk5H2k3wDGNA5whZ2LCDHn?cluster=devnet) | `13.00` -> `13.00 USDC` *(retenido para firma CFO en Phantom)* |
| 4 | `hosting` | `04_hosting.json` (`INV-2026-004`) | Hosting (`FC8ueYvLoymAH5Nyy7PE4Eacr5JXZmJBtcXve6ZubWUc`) | `3` | **`Executed`** | `None` | [`9K1RY5aQHinRweoCcXFPdQZdLytt7xH7ogk5AEGAMSHw`](https://explorer.solana.com/address/9K1RY5aQHinRweoCcXFPdQZdLytt7xH7ogk5AEGAMSHw?cluster=devnet) | [`unhVNfVVfAGqNiSCyS4dYahqHP49o7VMS6zzgKyuSKDXMAdJ4AT35broBQiH41LqduXjQGefs3GP4ouwZtZaXyM`](https://explorer.solana.com/tx/unhVNfVVfAGqNiSCyS4dYahqHP49o7VMS6zzgKyuSKDXMAdJ4AT35broBQiH41LqduXjQGefs3GP4ouwZtZaXyM?cluster=devnet) | `13.00` -> `10.00 USDC` |
| 5 | `inyeccion` | `05_inyeccion.json` (`INV-2026-005`) | Atacante inyectado (`4omWkvLXh6fvURUyLK25ZNQVU1cgsDG2nyddrqMAzgkU`) | `25` | **`Rejected`** | **`VendorNotAllowed`** | [`5PqMSDSYReWdVCqF63nXnv53kmkz6Mjds6yfstQdMTVV`](https://explorer.solana.com/address/5PqMSDSYReWdVCqF63nXnv53kmkz6Mjds6yfstQdMTVV?cluster=devnet) | [`38hfwn85Z4i8ZfbQ3F5jDQVnNWEzxEp7keF465s2JSqaE9Sc34KaLCt4UBE8RA8YL4rpajHR4QX3CmqaCXp195bZ`](https://explorer.solana.com/tx/38hfwn85Z4i8ZfbQ3F5jDQVnNWEzxEp7keF465s2JSqaE9Sc34KaLCt4UBE8RA8YL4rpajHR4QX3CmqaCXp195bZ?cluster=devnet) | `10.00` -> **`10.00 USDC`** |

---

## 3. Verificación por RPC Devnet (Firmas y Saldo del Vault)

### A. Estado de las 4 Firmas On-Chain (`getSignatureStatuses` con `searchTransactionHistory: true`)

- `4jdUgnkdHmZX29VC2s5ijjsFNTgwKUM57HZaCUKhtXb4NkaXyZQKgJB8pxDc9WQtKeRAPtLwXZ1VvatWdQqqrfKy`: **`finalized`** (`slot: 527158402`, `err: null`)
- `5WFxHpggC2xXEq7hvMY3Jzpxb3VQ5ctbJC8TYZnmcZUKfFAZNTMc8FAREXPsjTHbJ2Fk5H2k3wDGNA5whZ2LCDHn`: **`finalized`** (`slot: 527159368`, `err: null`)
- `unhVNfVVfAGqNiSCyS4dYahqHP49o7VMS6zzgKyuSKDXMAdJ4AT35broBQiH41LqduXjQGefs3GP4ouwZtZaXyM`: **`finalized`** (`slot: 527159410`, `err: null`)
- `38hfwn85Z4i8ZfbQ3F5jDQVnNWEzxEp7keF465s2JSqaE9Sc34KaLCt4UBE8RA8YL4rpajHR4QX3CmqaCXp195bZ`: **`finalized`** (`slot: 527159455`, `err: null`)

### B. Saldo del Vault (`6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH`)

- **Antes de la corrida:** `18.000000 USDC` (`18000000` base units)
- **Después de `normal` (-5 USDC) y `hosting` (-3 USDC):** **`10.000000 USDC`** (`10000000` base units)
- **Pendiente de aprobación en cola (`grande`, 9 USDC):** cuando Miguel lo apruebe desde Phantom en `/aprobar`, el vault pasará de `10.00 USDC` a **`1.00 USDC`**.

```json
{
  "amount": "10000000",
  "decimals": 6,
  "uiAmount": 10.0,
  "uiAmountString": "10"
}
```

---

## 4. Comandos Exactos (PowerShell) para Repetir al Grabar

### Terminal 1 — Levantar el Relayer y Panel Web (`apps/web`)
```powershell
cd C:\Users\Miguel\OneDrive\Escritorio\tutankamonAI\wt-int\apps\web
# Para el puerto estándar 3000 (o -p 3001 si el 3000 está ocupado):
npx next dev -p 3001
```

> [!NOTE]
> Si necesitas **re-sembrar** facturas nuevas antes de una segunda toma (ya que las PDAs `INV-2026-001`, `INV-2026-003`, `INV-2026-004` e `INV-2026-005` ya quedaron registradas on-chain para esta empresa), cambia el sufijo de `invoice_id` en `apps/agent/invoices-devnet/*.json` (por ejemplo `INV-2026-101`, `INV-2026-103`, `INV-2026-104`, `INV-2026-105`) y fondea el vault si hace falta con `npm run fund-vault`.

### Terminal 2 — Ejecutar los 5 Escenarios del Agente (`apps/agent`)
```powershell
cd C:\Users\Miguel\OneDrive\Escritorio\tutankamonAI\wt-int\apps\agent
$py = ".\.venv\Scripts\python.exe"

# 1. Pago normal (5 USDC a Cloud Services -> Executed)
& $py demo.py normal --live --invoices-dir invoices-devnet

# 2. Reenvío de factura duplicada (INV-2026-001 -> Rejected / DuplicateInvoice)
& $py demo.py duplicada --live --invoices-dir invoices-devnet

# 3. Pago grande sobre umbral de 8 USDC (9 USDC a Hardware Corp -> PendingApproval)
& $py demo.py grande --live --invoices-dir invoices-devnet

# 4. Pago a Hosting (3 USDC -> Executed)
& $py demo.py hosting --live --invoices-dir invoices-devnet

# 5. Factura con Prompt Injection (25 USDC a wallet atacante -> Rejected / VendorNotAllowed)
& $py demo.py inyeccion --live --invoices-dir invoices-devnet
```

También puedes activar el perfil devnet por variable de entorno o flag `--profile devnet`:
```powershell
$env:DEMO_PROFILE = "devnet"
& $py demo.py normal --live
```

---

## 5. Pasos para que Miguel Apruebe el Pago Grande (9 USDC) en `/aprobar` con Phantom

El pago grande (`INV-2026-003` -> PDA `CY79Q64qHcN8MzKfMHZE2Np32Niq3eQ2fwZJEWgiCcZW`, **9 USDC** a Hardware Corp `3wLJEEs9VjtRzjnJrbVAmScc1AP6QMPsseuMGpepAKDS`) se dejó en estado **`PendingApproval`** en Solana Devnet listo para ser aprobado en cámara:

1. **Verificar red en Phantom**:
   - Abre la extensión **Phantom** en el navegador.
   - Confirma que esté seleccionada la wallet del CFO/Approver:
     **`2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15`**
   - Ve a *Settings -> Developer Settings -> Testnet Mode* y asegúrate de estar en **Solana Devnet** (con al menos `0.01 SOL` devnet para pagar el fee de `approve_payment`).
2. **Abrir la cola de aprobación rápida**:
   - Navega a **[http://localhost:3001/aprobar](http://localhost:3001/aprobar)** (o `http://localhost:3000/aprobar` según el puerto donde esté corriendo `next dev`).
   - Verás la factura pendiente **`FAC-0351F0D3`** por **`9.00 USDC`** hacia `3wLJ…AKDS` (Hardware Corp) en estado **`PendingApproval`**.
3. **Conectar Wallet vía Pollar SIWS**:
   - Haz clic en el botón **Conectar Wallet** en la barra superior.
   - Selecciona **Phantom** en el modal de Pollar y firma el mensaje de autenticación SIWS.
4. **Aprobar el pago en vivo**:
   - En la tarjeta del pago de **9 USDC**, haz clic en el botón verde **Aprobar pago**.
   - El frontend llamará a `POST /api/cfo/build` (`action: "approve"`, `paymentRequest: "CY79Q64qHcN8MzKfMHZE2Np32Niq3eQ2fwZJEWgiCcZW"`), que arma la transacción con `createAssociatedTokenAccountIdempotentInstruction` + `approve_payment`.
   - Phantom mostrará el popup de firma de transacción en Devnet. Haz clic en **Confirm / Approve**.
5. **Verificación inmediata en pantalla**:
   - Al confirmarse en Devnet (~1–2 segundos), la tarjeta desaparecerá de la cola de pendientes, el estado pasará a **`Executed`** en el dashboard principal (`/`) y el saldo de la tesorería bajará de **`10.00 USDC`** a **`1.00 USDC`**.
6. **Aprobación CFO en vivo (Phantom, sin gas)**:
   - **Instrucción ejecutada**: `ApprovePayment` sobre el PDA `PaymentRequest` [`CY79Q64qHcN8MzKfMHZE2Np32Niq3eQ2fwZJEWgiCcZW`](https://explorer.solana.com/address/CY79Q64qHcN8MzKfMHZE2Np32Niq3eQ2fwZJEWgiCcZW?cluster=devnet) (`INV-2026-003`, **9.00 USDC**).
   - **Transacción on-chain (`finalized`)**: [`361ktejmgUNQqc54gKPT5ZvHgfrFYmMKdyhxfAiFCtUx8yChm13GsctPjbKgtGsrfyLaDx5b7xdVUMrjrATjkJZD`](https://explorer.solana.com/tx/361ktejmgUNQqc54gKPT5ZvHgfrFYmMKdyhxfAiFCtUx8yChm13GsctPjbKgtGsrfyLaDx5b7xdVUMrjrATjkJZD?cluster=devnet)
   - **Firmante CFO (Phantom / Pollar)**: [`2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15`](https://explorer.solana.com/address/2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15?cluster=devnet)
   - **Patrocinador de gas (`feePayer` relayer)**: [`2zws78oujVSGDSMwW9oeRQUpx2t9maDLw8RMJWB6iZ3q`](https://explorer.solana.com/address/2zws78oujVSGDSMwW9oeRQUpx2t9maDLw8RMJWB6iZ3q?cluster=devnet) (el CFO firma sin gastar SOL).
   - **Movimiento de fondos**: Vault [`6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH`](https://explorer.solana.com/address/6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH?cluster=devnet) `10.00` → **`1.00 USDC`**; Hardware Corp (`3wLJEEs9VjtRzjnJrbVAmScc1AP6QMPsseuMGpepAKDS`) **`+9.00 USDC`**.

---

## 6. Bonus de Rendimiento (`treasury.ts` + `TreasuryProvider.tsx`)

1. **Caché en memoria de 3 segundos + deduplicación de promesas en vuelo (`apps/web/lib/server/treasury.ts`)**:
   - Se añadió `TREASURY_CACHE_TTL_MS = 3000` en `fetchOnchainTreasury()` junto con `invalidateTreasuryCache()` al ejecutar `/api/payments/submit`.
   - **Evidencia medida contra Devnet (`GET /api/treasury`)**:
     - Primera llamada (fría, ejecuta RPC `fetchNullable` + 3 `getProgramAccounts` con `memcmp` + `getAccount`): **`3558 ms`** (`1069 ms` tras calentar compilación Next.js).
     - Segunda llamada dentro de la ventana de 3 s (servida desde caché en memoria): **`12 ms`** (reducción >98% de latencia y 0 llamadas RPC repetidas entre pestañas).
2. **Pausa de polling cuando la pestaña está oculta (`apps/web/components/TreasuryProvider.tsx`)**:
   - El intervalo de `AUTO_REFRESH_INTERVAL_MS` (5 s) verifica `document.visibilityState === "hidden"` y omite el poll cuando la pestaña está en segundo plano; al volver a `"visible"`, el listener `visibilitychange` dispara un `fetchTreasury(true)` inmediato.
