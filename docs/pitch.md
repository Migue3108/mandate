# Pitch y Guion de Defensa — Mandate

Documento de referencia para el jurado y presentación de **Mandate** (Hackathon Solana / Pollar 2026). Basado en el programa Anchor ([`8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`](https://explorer.solana.com/address/8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi?cluster=devnet)), desplegado en devnet y probado end-to-end en localnet (ver `docs/build/deploy-devnet.md` y `docs/build/e2e-localnet.md`), el SDK de Pollar v0.12.x y la auditoría de seguridad del proyecto (`docs/security-review.md`).

---

## 1. Pitch de 60 segundos (para jueces)

> *"Hoy las empresas buscan que sus agentes de IA operen de forma autónoma: pagar APIs, contratar servidores, renovar licencias o comprar insumos. Pero darles una tarjeta corporativa o una wallet con saldo propio es un riesgo inaceptable: un prompt injection, una alucinación o un bucle imprevisto pueden vaciar la tesorería.*
>
> *Mandate resuelve este problema con una tesorería on-chain en Solana diseñada para agentes de IA empresariales.*
>
> *En Mandate, el agente de IA **nunca custodia dinero**. El capital vive en un vault Anchor en USDC controlado por una PDA corporativa. El agente solo tiene una llave de firma registrada en una `AgentPolicy`. Cada vez que el agente solicita un pago, el programa de Solana evalúa las reglas on-chain de forma determinista:*
>
> 1. *Verifica lista blanca de proveedores autorizados (`VendorRule`).*
> 2. *Valida límites por transacción, topes diarios y ventanas horarias.*
> 3. *Si supera el umbral automático, lo retiene en `PendingApproval` para que el CFO lo autorice con Phantom vía Sign In With Solana.*
> 4. *Si la factura se repite, el PDA determinista impide matemáticamente el doble pago.*
> 5. *Si se incumple alguna regla, la transacción **NO revierte**: queda registrada on-chain con estado `Rejected` y su motivo explícito para auditoría inmutable.*
>
> *Tu agente de IA puede pagar. Pero nunca puede robar, duplicar ni salirse del presupuesto."*

---

## 2. Por qué gana este proyecto

1. **Evolución empresarial de la idea de Pollar (*«AI agent with its own wallet»*):**
   La propuesta convencional le da una wallet con clave privada y fondos propios a un bot. Mandate resuelve la necesidad de gobernanza corporativa: separación de poderes y control de riesgo. El agente tiene identidad criptográfica para *pedir*, pero no custodia el capital para *sustraer*.

2. **Seguridad on-chain verificable (cero confianza en el prompt):**
   Los sistemas de agentes suelen confiar en que el prompt *"no pagará de más"*. En Mandate, **el LLM puede ser engañado al 100%** por una factura maliciosa; el programa Anchor en Solana rechaza la transacción en la máquina virtual (`RejectReason::VendorNotAllowed` o `OverPerTxLimit`) sin mover un solo centavo del vault. Además, la transacción no revierte: deja registro on-chain como `Rejected` con su motivo.

3. **Arquitectura completa y verificada de punta a punta:**
   - Contrato Anchor desplegado en devnet ([`8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`](https://explorer.solana.com/address/8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi?cluster=devnet)) y probado end-to-end en localnet, con suite de tests automáticos aprobados.
   - Panel CFO web en Next.js con autenticación SIWS y Wallet Standard Adapter de Pollar.
   - Relayer seguro que actúa como fee payer e inspecciona transacciones y cuentas ATA antes de firmar.
   - Agente en Python con Gemini y cliente MCP de Pollar en tiempo real.

---

## 3. Diferenciadores frente a una wallet normal con límites

| Vector de Riesgo | Wallet Tradicional / Multisig Convencional | Mandate (Tesorería On-Chain con Anchor) |
|---|---|---|
| **Custodia de fondos** | La clave del agente custodia SOL/USDC directamente en su balance. | **Cero custodia:** el agente solo tiene llave operativa. El saldo reside en el vault PDA de la empresa. |
| **Prompt Injection** | Si el LLM es engañado para enviar fondos a un atacante, la transacción se ejecuta. | **Bloqueo matemático on-chain:** si la wallet no está en `VendorRule`, el contrato rechaza el pago sin transferir fondos y registra el intento. |
| **Doble facturación** | Reintentos de red o facturas duplicadas pagan dos veces el mismo monto. | **PDA determinista de factura:** `["invoice", company, sha256(invoice_id)]`. Es imposible reinicializar una factura ya procesada. |
| **Supervisión del CFO** | Binario: o el bot tiene permiso total o un humano debe firmar cada micro-pago. | **Aprobación escalonada:** pagos menores fluyen automáticos dentro de límites; pagos grandes pasan a `PendingApproval` para firma con Phantom. |
| **Parada de emergencia** | Revocar llaves fuera de banda o pausar cuentas bancarias completas. | **Kill Switch jerárquico on-chain:** el CFO puede pausar un agente individual, un departamento o toda la empresa en una sola transacción. |
| **Auditoría de intentos** | Las transacciones no autorizadas fallan revirtiendo y no dejan rastro on-chain. | **Registro explícito de rechazos:** un pago rechazado **NO revierte**; queda registrado on-chain como `Rejected` con su motivo (`reason`) para auditoría inmutable. |

---

## 4. 10 preguntas probables del jurado (con respuesta corta y honesta)

### 1. ¿Qué pasa si un atacante roba la llave privada del agente?
**R:** No puede robar los fondos. La llave del agente no tiene USDC ni autoridad sobre el vault PDA de la empresa. El atacante solo podría solicitar pagos a proveedores previamente autorizados por el admin, respetando el límite por transacción y el tope diario. Si intenta enviar un monto mayor, la transacción cae en `PendingApproval` y requiere la firma del CFO en Phantom.

### 2. ¿Por qué eligieron Solana para esta arquitectura?
**R:** Por dos razones críticas: **finalidad en sub-segundos** (necesaria para que un agente autónomo confirme compras en flujos automatizados en tiempo real) y **costos de transacción ultra-bajos** (< $0.001 USD), lo que hace viable auditar intentos rechazados (sin revertir) e inicializar PDAs de facturas sin que las comisiones superen el monto del pago.

### 3. ¿Cómo entra Pollar en este flujo y por qué es indispensable?
**R:** Pollar aporta la infraestructura de experiencia de usuario y conectividad:
1. **Login por correo:** permite a proveedores o directivos acceder sin gestionar seed phrases.
2. **Firma SIWS del CFO:** autenticación y firma de instrucciones Anchor mediante Phantom con `@pollar/solana-wallet-standard-adapter`.
3. **Pollar MCP:** expone `get_wallet_balances` como herramienta de solo lectura para que el agente consulte saldos sin exponer credenciales críticas.
4. **sendPayment patrocinado:** fondeo directo sin fricción de gas para transferencias nativas.
5. **Rampa MXN/SPEI:** pasarela directa fiat-cripto para tesorerías en México y Latinoamérica.

### 4. ¿Qué cosas funcionan hoy en localnet/devnet y qué cosas solo en mainnet? (Transparencia técnica)
**R:** Con total transparencia:
- **Probado y funcional:** todo el programa Anchor (vault, políticas, kill switch, aprobación CFO desplegado en devnet en [`8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`](https://explorer.solana.com/address/8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi?cluster=devnet) y probado end-to-end en localnet), relayer Next.js, agente Python con Gemini, MCP de saldos y login SIWS.
- **Solo Mainnet:** las rampas fiat SPEI/MXN de Pollar (en devnet solo se despliega la cotización informativa) y agregadores de swaps/bridge de liquidez.

### 5. ¿Quién paga los fees de las transacciones en Solana?
**R:** El **relayer** (`/api/payments/submit`). Como los agentes y usuarios no deberían preocuparse por mantener balance de SOL nativo para gas, el relayer actúa como `fee payer` de la red. Para evitar abusos, el relayer valida mediante un secreto compartido (`x-mandate-agent-key`), verifica la firma del agente e inspecciona que las instrucciones sean exclusivamente del programa Mandate.

### 6. ¿Cómo se audita lo que hace el agente si un pago es rechazado?
**R:** A diferencia de un contrato típico que hace `assert` y revierte (borrando todo rastro), en Mandate un pago rechazado **NO revierte**: guarda el intento en la cuenta PDA `PaymentRequest` con estado `Rejected` y el motivo exacto (`VendorNotAllowed`, `OverDailyLimit`, `OutsideHours`, `Paused`, etc.) y emite el evento on-chain `PaymentRejected`. El panel del CFO muestra la bitácora completa en tiempo real.

### 7. ¿Un agente podría auto-aprobarse un pago retenido en `PendingApproval`?
**R:** No. La instrucción `approve_payment` exige como firmante obligatorio al `approver` (el CFO) registrado en la cuenta `Company` (`has_one = approver`). Además, el programa valida on-chain con el error `KeyRoleCollision` que la llave del agente nunca sea idéntica a la del `approver` ni a la del `admin`.

### 8. ¿Qué pasa si una factura legítima es rechazada temporalmente (por ejemplo, por estar fuera de horario)?
**R:** Como el PDA de la factura se deriva de `sha256(invoice_id)`, queda inmutable como evidencia (no revierte, queda `Rejected`). Para reintentar la operación dentro del horario hábil, el sistema del emisor simplemente genera un identificador de intento (por ejemplo `INV-2026-001#R1`), manteniendo trazabilidad clara entre el intento fallido y el exitoso.

### 9. ¿Cómo garantizan que el relayer no altere la transacción antes de mandarla a Solana?
**R:** El agente firma criptográficamente el mensaje de la transacción con su clave Ed25519 usando `solders`. Si el relayer modificara el proveedor, el monto o cualquier cuenta, la firma del agente quedaría inválida y los validadores de Solana rechazarían el bloque de inmediato. Además, el agente verifica antes de firmar que la transacción solo contenga la instrucción `request_payment` esperada.

### 10. ¿Cuál es el siguiente paso del producto hacia producción?
**R:** Tres hitos concretos:
1. **Soporte de Token-2022:** integración con extensiones de transfer hooks para retenciones fiscales automáticas.
2. **Límite dinámico multi-agente:** sincronización de presupuestos jerárquicos entre flotas de agentes concurrentes.
3. **Integración con rampa SPEI directa en Mainnet:** para que una factura en PDF en pesos mexicanos sea liquidada instantáneamente en USDC on-chain hacia proveedores globales.
