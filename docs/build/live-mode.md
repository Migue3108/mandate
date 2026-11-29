# Modo en Vivo (Solana Devnet) y Firma Gasless del CFO — Agente A34

## 1. Contexto y Hallazgo Crítico

En la prueba en vivo sobre Solana Devnet, cuando el CFO aprobó la factura en la interfaz web, **no ocurrió ningún cambio on-chain**:
- El vault de la empresa (`6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH`) permaneció en **10.00 USDC**.
- El `PaymentRequest` `CY79Q64qHcN8MzKfMHZE2Np32Niq3eQ2fwZJEWgiCcZW` (**9.00 USDC** de `Hardware Corp`, `INV-2026-003`) permaneció en estado `PendingApproval`.

### Causa raíz doble
1. **Aprobación en Modo Demo**: la interfaz operaba o permitía ejecutar la acción sobre el estado simulado (`SIMULATED_DEMO`) sin distinguir explícitamente el rol de la wallet conectada frente al `company.approver` on-chain.
2. **`feePayer = approver` sin SOL**: `buildCfoTx` en `apps/web/lib/server/treasury.ts` construía la transacción con `feePayer: input.approver` e incluía `createAssociatedTokenAccountIdempotentInstruction(input.approver, ...)`. Dado que la wallet Phantom del CFO (`2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15`) tiene **0 SOL** en devnet, nunca podría pagar la renta de una ATA ni el fee de red de Solana.

---

## 2. Arquitectura de Solución Implementada

### 2.1 CFO sin Gas (Relayer como `feePayer` + Co-firma validada)

1. **`POST /api/cfo/build` (`buildCfoTx` en `apps/web/lib/server/treasury.ts`)**:
   - Verifica on-chain que `input.approver` coincida con `company.approver` (`2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15`) y que el `PaymentRequest` esté en estado `PendingApproval`.
   - En `approve`, si la ATA de USDC del proveedor (`vendorToken`) aún no existe on-chain, el relayer la crea previamente en una transacción independiente pagada por el relayer.
   - Construye la transacción del CFO con **`feePayer: relayer.publicKey`** y **exactamente 1 instrucción** al programa Mandate (`approve_payment`, `reject_payment` o `set_paused`).
   - Devuelve la transacción serializada en base64 (`requireAllSignatures: false`).

2. **Firma parcial del CFO en Phantom vía Pollar**:
   - El frontend invoca `client.signSolanaTransaction(txBase64)` del SDK `@pollar/react`.
   - Phantom agrega únicamente la firma criptográfica del CFO (`approver`) sin requerir saldo de SOL.

3. **`POST /api/cfo/submit` (`apps/web/app/api/cfo/submit/route.ts` + `apps/web/lib/server/cfo-tx-validator.ts`)**:
   Antes de que el relayer co-firme como `feePayer` y envíe la transacción a Solana devnet, valida estrictamente:
   - **Tamaño**: transacción legacy `<= 1232` bytes (`MAX_SOLANA_TX_BYTES`).
   - **`feePayer`**: `tx.feePayer.equals(relayer.publicKey)`.
   - **Programas e instrucciones**: únicamente instrucciones opcionales de `ComputeBudgetProgram` + **EXACTAMENTE 1 instrucción** dirigida a `MANDATE_PROGRAM_ID` (`8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`). Cualquier instrucción extra (`SystemProgram.transfer`, `SPL Token transfer`, etc.) es rechazada.
   - **Allowlist de discriminadores Anchor (8 bytes)**:
     - `approve_payment`: `[21, 123, 195, 139, 107, 141, 34, 187]`
     - `reject_payment`: `[199, 215, 82, 136, 197, 236, 68, 26]`
     - `set_paused`: `[91, 60, 125, 192, 176, 225, 166, 218]`
   - **Autoridad on-chain**: `ix.keys[0].pubkey` debe coincidir con `company.approver` leído on-chain desde la cuenta `Company` (`At9KthF63qK1KUUwKHo4G4B48ZZkChg1rKFTRG9pLZdJ`), y `ix.keys[1].pubkey` debe coincidir con el PDA `Company`.
   - **Firma criptográfica del CFO**: la firma de `company.approver` debe estar presente y `tx.verifySignatures(false)` debe ser `true`.
   - **Blockhash reciente**: verifica `connection.isBlockhashValid(recentBlockhash, { commitment: "confirmed" })`.
   - **Rate limit en memoria**: ventana deslizante (`createInMemoryRateLimiter`, 15 solicitudes / 60 s por IP).
   - **Higiene de errores y caché**: errores claros en español sin detalles internos; invalida siempre `treasuryCache` (`invalidateTreasuryCache()`) tras confirmar y devuelve `{ signature, action }`.

### 2.2 Modo en Vivo por Defecto y Control de Roles en UI

- **Modo en vivo por defecto (`TreasuryProvider.tsx`)**:
  - Cuando `NEXT_PUBLIC_POLLAR_API_KEY` está configurado (`POLLAR_ENABLED === true`), la aplicación inicia en **Modo en vivo** (`isDemoMode = false`, `isOnchain = true`), leyendo directamente `/api/treasury` desde Solana devnet.
  - El **Modo Demo** solo se activa si el usuario pulsa explícitamente el botón switch **`En vivo` / `Modo Demo`** en la barra superior.
- **Botón `Conectar wallet` y Rol (`WalletButton.tsx`)**:
  - Abre el modal de Pollar (Phantom SIWS y correo).
  - Al autenticarse, muestra la dirección corta (`2rue…gU15`) junto con el badge de rol:
    - **`CFO`** (verde) si la wallet externa coincide con `company.approver` leído on-chain.
    - **`Solo lectura`** (ámbar) si es otra wallet o una cuenta por correo.
- **Gating estricto y Feedback On-Chain (`ApprovalQueue.tsx`, `KillSwitch.tsx`)**:
  - En Modo en vivo, los botones **Aprobar**, **Rechazar** y **Kill Switch** están habilitados **únicamente** cuando `walletRole === "cfo"`.
  - Tras confirmar la firma gasless, se muestra un banner/toast con la firma de la transacción y un enlace directo a **Solana Explorer (`?cluster=devnet`)**.
  - Errores humanizados para rechazo en Phantom, pérdida de conexión, blockhash expirado o solicitud ya resuelta.

---

## 3. Pruebas Unitarias y Verificación (ISO/IEC/IEEE 29119)

Archivo: `apps/web/lib/server/cfo-tx-validator.test.mjs`

| Caso de prueba | Entrada | Salida esperada | Resultado |
| --- | --- | --- | --- |
| Transacción CFO válida | `feePayer = relayer`, `ComputeBudget` + `approve_payment`, firmada parcialmente por `approver` | `instructionName === "approve_payment"` | PASS |
| Otro programa arbitrario | Instrucción dirigida a un `programId !== MANDATE_PROGRAM_ID` | Rechazo `400 Programa no permitido` | PASS |
| Instrucción extra `SystemProgram` / `SPL Token` | `approve_payment` + `SystemProgram.transfer` o `createTransferInstruction` | Rechazo `400 Programa no permitido` | PASS |
| Falta firma del `approver` | Transacción sin `tx.partialSign(approver)` | Rechazo `400 Falta la firma del CFO` | PASS |
| `approver` distinto al registrado on-chain | Firmada por otra llave (`attackerApprover !== company.approver`) | Rechazo `403 El firmante no coincide con el approver` | PASS |
| `feePayer` distinto al relayer | `feePayer = wrongFeePayer` | Rechazo `400 El feePayer de la transacción debe ser el relayer` | PASS |
| Discriminador de Mandate fuera de allowlist | `set_approver` (`[139, 202, 200, 122, 109, 173, 219, 116]`) | Rechazo `400 Instrucción de Mandate no autorizada` | PASS |
| Rate limiter en memoria | Más de `N` solicitudes dentro de la ventana | Rechazo `429 Demasiadas solicitudes` | PASS |

---

## 4. Pasos para que Miguel Apruebe el Pago de 9 USDC en Vivo

1. Abre **`http://localhost:3000/aprobar`** en el navegador donde tengas tu extensión **Phantom** con la cuenta del CFO (`2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15`).
2. Verifica en la barra superior que el indicador muestre **`En vivo`** y que el vault esté en **`10.00 USDC`**.
3. Haz clic en **`Conectar wallet`**, elige **Phantom** en el modal de Pollar y firma el mensaje SIWS (Sign-In With Solana).
4. Confirma que el botón superior muestre **`2rue…gU15`** con el badge verde **`CFO`**.
5. En la tarjeta pendiente **`INV-2026-003` · `Hardware Corp` (`9.00 USDC`)**, haz clic en **`Aprobar`** y luego en **`Confirmar y firmar (9.00 USDC)`**.
6. Aprueba la transacción en el popup de **Phantom** (no necesitas SOL en Phantom; el relayer patrocina el fee).
7. Observa el banner de confirmación con el enlace a **Solana Explorer (Devnet)** y verifica que el **Vault USDC (On-Chain)** baje de **`10.00 USDC` a `1.00 USDC`** y el pago pase a **`Ejecutado`**.
