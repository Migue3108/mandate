# Programa `mandate` (Anchor 0.31.1)

Escrito sin compilar (no había toolchain de Solana disponible). **Primer paso del rol on-chain:**

```bash
# Linux / WSL2 / macOS, desde mandate/
npm install
anchor build          # genera target/deploy/mandate-keypair.json
anchor keys sync      # pone el program ID real en lib.rs y Anchor.toml
anchor build
anchor test           # validador local, 6 casos del demo
anchor deploy --provider.cluster devnet
```

Si `anchor build` falla, los errores más probables son de tipos/lifetimes en
`instructions/payments.rs` (Box/Option de cuentas). Corrígelos ahí; la lógica no cambia.

## Cuentas (PDAs)

| Cuenta | Semillas |
| --- | --- |
| `Company` | `["company", admin]` |
| Vault | ATA de USDC con authority = PDA `Company` (fondear = enviar USDC al PDA de la empresa) |
| `Department` | `["dept", company, name]` |
| `AgentPolicy` | `["agent", department, agent]` |
| `VendorRule` | `["vendor", department, vendor]` |
| `PaymentRequest` | `["invoice", company, sha256(invoice_id)]` |

## `request_payment(invoice_hash: [u8;32], amount: u64)` — para el relayer

Firmantes: `payer` (relayer, fee payer y renta) y `agent`.

Cuentas, en orden: `payer`, `agent`, `company`, `department`, `agent_policy`, `vendor`,
`vendor_rule` (opcional: pasar `null` si la cuenta no existe), `payment_request`, `vault`,
`vendor_token`, `token_program`, `system_program`.

El relayer debe anteponer `createAssociatedTokenAccountIdempotentInstruction(payer, vendorToken, vendor, mint)`
para que `vendor_token` exista incluso para wallets no permitidas (así el intento queda
registrado como `Rejected` en vez de fallar).

Resultados:
- `Executed`: transfirió del vault al proveedor.
- `PendingApproval`: monto > `approval_threshold`; espera `approve_payment` firmado por el CFO.
- `Rejected` + `reason`: `Paused`, `VendorNotAllowed`, `OverPerTxLimit`, `OverDailyLimit`,
  `OutsideHours`, `InsufficientBudget`, `InsufficientFunds`, `RejectedByApprover`.
- La transacción falla (sin registro nuevo) si la factura ya existe: anti doble pago.

## Otras instrucciones

- `init_company(approver)`, `set_approver(approver)`
- `create_department(name, budget_per_period, period_secs)`
- `register_agent(agent, limits)`, `update_agent_limits(limits)` — `limits = { max_per_tx, max_per_day, approval_threshold, hour_start_utc, hour_end_utc }` (inicio == fin = 24 h)
- `set_vendor_rule(vendor, max_per_tx, enabled)` — crea o actualiza
- `approve_payment()`, `reject_payment()` — firma el CFO
- `set_paused(target: Company|Department|Agent, paused)` — firma admin o CFO; pasar `department`/`agent_policy` según el objetivo
