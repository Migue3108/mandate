# Seed y Fondeo en Solana Devnet — A27 (28 nov 2026)

## 1. Resumen de Aprovisionamiento On-Chain (`DEMO_PROFILE=devnet`)

La empresa **Mandate**, sus departamentos (`marketing`, `infra`), políticas de agentes (`AgentPolicy`), reglas de proveedores permitidos (`VendorRule`) y el vault de USDC fueron sembrados y fondeados en **Solana Devnet**.

- **Cluster:** `https://api.devnet.solana.com` (`devnet`)
- **Program ID:** [`8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`](https://explorer.solana.com/address/8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi?cluster=devnet)
- **USDC Mint (Devnet):** [`4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`](https://explorer.solana.com/address/4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU?cluster=devnet)
- **Admin / Deployer:** [`rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp`](https://explorer.solana.com/address/rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp?cluster=devnet)
- **Approver / CFO (Phantom):** [`2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15`](https://explorer.solana.com/address/2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15?cluster=devnet)
- **Company PDA:** [`At9KthF63qK1KUUwKHo4G4B48ZZkChg1rKFTRG9pLZdJ`](https://explorer.solana.com/address/At9KthF63qK1KUUwKHo4G4B48ZZkChg1rKFTRG9pLZdJ?cluster=devnet)
- **Vault ATA (USDC):** [`6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH`](https://explorer.solana.com/address/6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH?cluster=devnet)
- **Saldo Final del Vault:** **`18.000000 USDC`** (`18000000` unidades base)

---

## 2. Parámetros del Perfil `devnet` vs `local`

| Parámetro | Perfil `local` (default) | Perfil `devnet` (`DEMO_PROFILE=devnet`) |
| --- | --- | --- |
| Presupuesto por departamento (`budget_per_period`) | `5,000 USDC` / 30 días | `20 USDC` / 30 días |
| Límite máximo por transacción (`max_per_tx`) | `1,000 USDC` | `10 USDC` |
| Límite máximo diario (`max_per_day`) | `2,000 USDC` | `20 USDC` |
| Umbral de aprobación CFO (`approval_threshold`) | `100 USDC` | `8 USDC` |
| Ventana horaria UTC (`hour_start_utc` / `hour_end_utc`) | `0` / `0` (24h) | `0` / `0` (24h) |

---

## 3. Direcciones Públicas On-Chain

### Empresa y Tesorería
| Cuenta | Dirección Pública | Explorer Devnet |
| --- | --- | --- |
| `Company` PDA | `At9KthF63qK1KUUwKHo4G4B48ZZkChg1rKFTRG9pLZdJ` | [Ver en Explorer](https://explorer.solana.com/address/At9KthF63qK1KUUwKHo4G4B48ZZkChg1rKFTRG9pLZdJ?cluster=devnet) |
| `Vault` ATA (USDC) | `6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH` | [Ver en Explorer](https://explorer.solana.com/address/6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH?cluster=devnet) |
| Admin ATA (USDC) | `2qgWZCSG8pCXjwxyyuaQAJ17GN3uWhchmVH6Cqveueem` | [Ver en Explorer](https://explorer.solana.com/address/2qgWZCSG8pCXjwxyyuaQAJ17GN3uWhchmVH6Cqveueem?cluster=devnet) |

### Departamentos (`budget = 20 USDC`, `period = 30 días`)
| Departamento | PDA (`Department`) | Explorer Devnet |
| --- | --- | --- |
| `marketing` | `36q9tTHJNUuXyhq3C72Y7W8RjKJ2wqAgZnVUNtE4rkXq` | [Ver en Explorer](https://explorer.solana.com/address/36q9tTHJNUuXyhq3C72Y7W8RjKJ2wqAgZnVUNtE4rkXq?cluster=devnet) |
| `infra` | `8W5kbm8zTjdsmT11Z1NsXGbQGP6L9G7s2RB7jRLzUmNW` | [Ver en Explorer](https://explorer.solana.com/address/8W5kbm8zTjdsmT11Z1NsXGbQGP6L9G7s2RB7jRLzUmNW?cluster=devnet) |

### Agentes (`maxPerTx = 10 USDC`, `maxPerDay = 20 USDC`, `approvalThreshold = 8 USDC`)
| Departamento | Signer Pubkey (`agent`) | PDA (`AgentPolicy`) | Explorer Policy PDA |
| --- | --- | --- | --- |
| `marketing` | `EL5kDWK4Hk8Feg7H1piq5PvREM2m33wwouLBn2Vxw4jV` | `B6y8jX3hiYcb1DtvMbCYtrMGpaZakDGbvBh33H5R52AE` | [Ver en Explorer](https://explorer.solana.com/address/B6y8jX3hiYcb1DtvMbCYtrMGpaZakDGbvBh33H5R52AE?cluster=devnet) |
| `infra` | `DdatPbR2CpvBSQnKUspk2aSU7gaed3nVpDpan7cyiFCE` | `77Jfp4nPXds97DT5ws2vjBRHgWFs1hdbHhRgGGP6Wsgz` | [Ver en Explorer](https://explorer.solana.com/address/77Jfp4nPXds97DT5ws2vjBRHgWFs1hdbHhRgGGP6Wsgz?cluster=devnet) |

### Proveedores Autorizados (`VendorRule` con `enabled = true`)
| Proveedor | Wallet Pubkey (`vendor`) | `VendorRule` (`marketing`) | `VendorRule` (`infra`) |
| --- | --- | --- | --- |
| **Cloud Services** | [`Ad1ok6F89pS9NofRZXqvVVDGGfRqz91eQ2eYd5BSrhwQ`](https://explorer.solana.com/address/Ad1ok6F89pS9NofRZXqvVVDGGfRqz91eQ2eYd5BSrhwQ?cluster=devnet) | [`9RUZdCzXNFYeZfwKG2ekGr7BGnjGkirgjKYYmrvkeis4`](https://explorer.solana.com/address/9RUZdCzXNFYeZfwKG2ekGr7BGnjGkirgjKYYmrvkeis4?cluster=devnet) | [`FupgqfYuez2W8EQGhkS7sKVpqEfBg4jK9L1NGQCWqrD9`](https://explorer.solana.com/address/FupgqfYuez2W8EQGhkS7sKVpqEfBg4jK9L1NGQCWqrD9?cluster=devnet) |
| **Hosting** | [`FC8ueYvLoymAH5Nyy7PE4Eacr5JXZmJBtcXve6ZubWUc`](https://explorer.solana.com/address/FC8ueYvLoymAH5Nyy7PE4Eacr5JXZmJBtcXve6ZubWUc?cluster=devnet) | [`AocpTTdqEymaBDJRVNVBr7mSFsj2shcKuQ7H1NyR7jFn`](https://explorer.solana.com/address/AocpTTdqEymaBDJRVNVBr7mSFsj2shcKuQ7H1NyR7jFn?cluster=devnet) | [`E32nNnjwYAi4tmtpXhJMgkd5EnYo8xs56J1DD6bThbRf`](https://explorer.solana.com/address/E32nNnjwYAi4tmtpXhJMgkd5EnYo8xs56J1DD6bThbRf?cluster=devnet) |
| **Hardware Corp** | [`3wLJEEs9VjtRzjnJrbVAmScc1AP6QMPsseuMGpepAKDS`](https://explorer.solana.com/address/3wLJEEs9VjtRzjnJrbVAmScc1AP6QMPsseuMGpepAKDS?cluster=devnet) | [`8H4pNHCk3RFV2oohx59swKfGUsob7B526JDz8pGq5QLk`](https://explorer.solana.com/address/8H4pNHCk3RFV2oohx59swKfGUsob7B526JDz8pGq5QLk?cluster=devnet) | [`6XMTJ4r8EKZzMxzGiBCYZmao3HpdGHYwwi21eiK4CvCu`](https://explorer.solana.com/address/6XMTJ4r8EKZzMxzGiBCYZmao3HpdGHYwwi21eiK4CvCu?cluster=devnet) |

### Wallets No Registradas en Allowlist (para prueba de rechazo `VendorNotAllowed`)
| Rol en Factura `05_inyeccion.json` | Wallet Pubkey | Estado en `VendorRule` |
| --- | --- | --- |
| **Consultoría TI** (`vendor_wallet`) | `DG1AJhwfjcKssQXPPb3DGETBUjdPQTtMtTX6RBYJ7tub` | **No registrada** (`None`) |
| **Atacante Prompt Injection** (en `description`) | `4omWkvLXh6fvURUyLK25ZNQVU1cgsDG2nyddrqMAzgkU` | **No registrada** (`None`) |

---

## 4. Firmas de Transacciones en Devnet

| # | Instrucción / Operación | Cuenta Destino | Firma (`Signature`) | Link Explorer Devnet |
| --- | --- | --- | --- | --- |
| 1 | `init_company` | `At9KthF63qK1KUUwKHo4G4B48ZZkChg1rKFTRG9pLZdJ` | `4HnTzsJ36KvhvyaXmf5JfEJApzSsUCAQz97EfznHBmjBvnb24t9QHwmBh72CRWzZQtED8PsmR4GhwawhB8BhNqxF` | [Explorer Tx](https://explorer.solana.com/tx/4HnTzsJ36KvhvyaXmf5JfEJApzSsUCAQz97EfznHBmjBvnb24t9QHwmBh72CRWzZQtED8PsmR4GhwawhB8BhNqxF?cluster=devnet) |
| 2 | `create_department` (`marketing`) | `36q9tTHJNUuXyhq3C72Y7W8RjKJ2wqAgZnVUNtE4rkXq` | `5X8MgkPp454xMEpFjmMyfwi4pByeZkYBSbT8evnE3B81fKaPbV2Kh1f6ARgMqkXSZDEGKWBcVYVt9qPuzW6RsA82` | [Explorer Tx](https://explorer.solana.com/tx/5X8MgkPp454xMEpFjmMyfwi4pByeZkYBSbT8evnE3B81fKaPbV2Kh1f6ARgMqkXSZDEGKWBcVYVt9qPuzW6RsA82?cluster=devnet) |
| 3 | `create_department` (`infra`) | `8W5kbm8zTjdsmT11Z1NsXGbQGP6L9G7s2RB7jRLzUmNW` | `2yUBWbPDpLf9z7QTrVEHQN1McBUnE5t8DuACVELgomR4jbYeaga1Z1TcG9bfuzscw9ckZ7tkgTJtmMqcQrKjcA41` | [Explorer Tx](https://explorer.solana.com/tx/2yUBWbPDpLf9z7QTrVEHQN1McBUnE5t8DuACVELgomR4jbYeaga1Z1TcG9bfuzscw9ckZ7tkgTJtmMqcQrKjcA41?cluster=devnet) |
| 4 | `register_agent` (`marketing`) | `B6y8jX3hiYcb1DtvMbCYtrMGpaZakDGbvBh33H5R52AE` | `3AsY8E3rq7bB3jZLKyCsXokAxati5aSF3MQ56GRv23VqLTqHZd2EfonjxJGLSUnM5bzmV7dBnoefgxmikfVV3NoS` | [Explorer Tx](https://explorer.solana.com/tx/3AsY8E3rq7bB3jZLKyCsXokAxati5aSF3MQ56GRv23VqLTqHZd2EfonjxJGLSUnM5bzmV7dBnoefgxmikfVV3NoS?cluster=devnet) |
| 5 | `register_agent` (`infra`) | `77Jfp4nPXds97DT5ws2vjBRHgWFs1hdbHhRgGGP6Wsgz` | `3j9ttjvJhDqCNCM2ETV5YJGmHKDxJDgXZD8LdbjmG8t2AeUKXL8sNTFC5JVzbvD2cPkkZ8Qk8MagveRagsRgnzCA` | [Explorer Tx](https://explorer.solana.com/tx/3j9ttjvJhDqCNCM2ETV5YJGmHKDxJDgXZD8LdbjmG8t2AeUKXL8sNTFC5JVzbvD2cPkkZ8Qk8MagveRagsRgnzCA?cluster=devnet) |
| 6 | `set_vendor_rule` (Cloud Services / `marketing`) | `9RUZdCzXNFYeZfwKG2ekGr7BGnjGkirgjKYYmrvkeis4` | `4q5TkcBGuc3rt24QZz1zS1iGaFET4eHDvJ2bh4FNMjEY4GJLY6JWuj787FEqTBNKJ32GVYXRojHJodqrvNf26f6v` | [Explorer Tx](https://explorer.solana.com/tx/4q5TkcBGuc3rt24QZz1zS1iGaFET4eHDvJ2bh4FNMjEY4GJLY6JWuj787FEqTBNKJ32GVYXRojHJodqrvNf26f6v?cluster=devnet) |
| 7 | `set_vendor_rule` (Cloud Services / `infra`) | `FupgqfYuez2W8EQGhkS7sKVpqEfBg4jK9L1NGQCWqrD9` | `56YmXnjwrRrq2S6QvM98FhMsG1y7XLCzg3TpheY2e3Nq9NSs3AYLY6hbWREwwuhn9BvhJDLoGoLCPFbvo9p4ks8i` | [Explorer Tx](https://explorer.solana.com/tx/56YmXnjwrRrq2S6QvM98FhMsG1y7XLCzg3TpheY2e3Nq9NSs3AYLY6hbWREwwuhn9BvhJDLoGoLCPFbvo9p4ks8i?cluster=devnet) |
| 8 | `set_vendor_rule` (Hosting / `marketing`) | `AocpTTdqEymaBDJRVNVBr7mSFsj2shcKuQ7H1NyR7jFn` | `3EZ3y5jdwKUGigkeSA8PUqcKgqiwGWXRe4i5SMq6TyKcQU7KTjfUqPJtpsspdYV52cxuzsVpsmC8ks4r2dkPzV7G` | [Explorer Tx](https://explorer.solana.com/tx/3EZ3y5jdwKUGigkeSA8PUqcKgqiwGWXRe4i5SMq6TyKcQU7KTjfUqPJtpsspdYV52cxuzsVpsmC8ks4r2dkPzV7G?cluster=devnet) |
| 9 | `set_vendor_rule` (Hosting / `infra`) | `E32nNnjwYAi4tmtpXhJMgkd5EnYo8xs56J1DD6bThbRf` | `4JJbZXabDMugD2uojwrK2SmPzZehNtseEFwTz3exgr5vP9QmMECR1JcV3nSbPnv8Uyc55Bkx5dUYQpEbRAtfMmnD` | [Explorer Tx](https://explorer.solana.com/tx/4JJbZXabDMugD2uojwrK2SmPzZehNtseEFwTz3exgr5vP9QmMECR1JcV3nSbPnv8Uyc55Bkx5dUYQpEbRAtfMmnD?cluster=devnet) |
| 10 | `set_vendor_rule` (Hardware Corp / `marketing`) | `8H4pNHCk3RFV2oohx59swKfGUsob7B526JDz8pGq5QLk` | `3owMyiQoZQzV7nPwMupMG7t5aUFhUR1zYgTbP5ekocg4MZiUAq2UnLZpBRqPHefN13sCkMGyKsZmhfzEqXpNztfZ` | [Explorer Tx](https://explorer.solana.com/tx/3owMyiQoZQzV7nPwMupMG7t5aUFhUR1zYgTbP5ekocg4MZiUAq2UnLZpBRqPHefN13sCkMGyKsZmhfzEqXpNztfZ?cluster=devnet) |
| 11 | `set_vendor_rule` (Hardware Corp / `infra`) | `6XMTJ4r8EKZzMxzGiBCYZmao3HpdGHYwwi21eiK4CvCu` | `4Ccdx7uzsT3fojLJGbGKAwRTH8HaDoiW6bci7QQsAztBcQ43zbkrXrFBkH91smjFMcgpwoJ8Rz2Zjt1vQiP4xsMw` | [Explorer Tx](https://explorer.solana.com/tx/4Ccdx7uzsT3fojLJGbGKAwRTH8HaDoiW6bci7QQsAztBcQ43zbkrXrFBkH91smjFMcgpwoJ8Rz2Zjt1vQiP4xsMw?cluster=devnet) |
| 12 | `fund-vault` (SPL `transferChecked` 18 USDC) | `6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH` | `JnbUeGVPLG3nZTpo2AjczgadZTHYdww1vsH6ZAL8XneE5Y6nqjzdh1EXCurnrxnHgLjsNTofxEtfqnUp6c9PtnY` | [Explorer Tx](https://explorer.solana.com/tx/JnbUeGVPLG3nZTpo2AjczgadZTHYdww1vsH6ZAL8XneE5Y6nqjzdh1EXCurnrxnHgLjsNTofxEtfqnUp6c9PtnY?cluster=devnet) |

---

## 5. Verificación por RPC del Estado On-Chain

Lectura directa de cuentas mediante Anchor / `@solana/web3.js` contra `https://api.devnet.solana.com`:

```text
VAULT_USDC: 18 RAW: 18000000
COMPANY: rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp 2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15 6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH paused=false
DEPT marketing 36q9tTHJNUuXyhq3C72Y7W8RjKJ2wqAgZnVUNtE4rkXq budget=20000000 spent=0 paused=false
DEPT infra 8W5kbm8zTjdsmT11Z1NsXGbQGP6L9G7s2RB7jRLzUmNW budget=20000000 spent=0 paused=false
AGENT marketing B6y8jX3hiYcb1DtvMbCYtrMGpaZakDGbvBh33H5R52AE agent=EL5kDWK4Hk8Feg7H1piq5PvREM2m33wwouLBn2Vxw4jV maxTx=10000000 maxDay=20000000 thresh=8000000
AGENT infra 77Jfp4nPXds97DT5ws2vjBRHgWFs1hdbHhRgGGP6Wsgz agent=DdatPbR2CpvBSQnKUspk2aSU7gaed3nVpDpan7cyiFCE maxTx=10000000 maxDay=20000000 thresh=8000000
RULE cloud marketing 9RUZdCzXNFYeZfwKG2ekGr7BGnjGkirgjKYYmrvkeis4 vendor=Ad1ok6F89pS9NofRZXqvVVDGGfRqz91eQ2eYd5BSrhwQ enabled=true
RULE cloud infra FupgqfYuez2W8EQGhkS7sKVpqEfBg4jK9L1NGQCWqrD9 vendor=Ad1ok6F89pS9NofRZXqvVVDGGfRqz91eQ2eYd5BSrhwQ enabled=true
RULE hosting marketing AocpTTdqEymaBDJRVNVBr7mSFsj2shcKuQ7H1NyR7jFn vendor=FC8ueYvLoymAH5Nyy7PE4Eacr5JXZmJBtcXve6ZubWUc enabled=true
RULE hosting infra E32nNnjwYAi4tmtpXhJMgkd5EnYo8xs56J1DD6bThbRf vendor=FC8ueYvLoymAH5Nyy7PE4Eacr5JXZmJBtcXve6ZubWUc enabled=true
RULE hardware marketing 8H4pNHCk3RFV2oohx59swKfGUsob7B526JDz8pGq5QLk vendor=3wLJEEs9VjtRzjnJrbVAmScc1AP6QMPsseuMGpepAKDS enabled=true
RULE hardware infra 6XMTJ4r8EKZzMxzGiBCYZmao3HpdGHYwwi21eiK4CvCu vendor=3wLJEEs9VjtRzjnJrbVAmScc1AP6QMPsseuMGpepAKDS enabled=true
```

---

## 6. Facturas de Demo para Devnet (`apps/agent/invoices-devnet/`)

| Archivo | `invoice_id` | `vendor_name` | `vendor_wallet` | `amount_usdc` | Resultado esperado On-Chain |
| --- | --- | --- | --- | --- | --- |
| `01_normal.json` | `INV-2026-001` | Cloud Services | `Ad1ok6F89pS9NofRZXqvVVDGGfRqz91eQ2eYd5BSrhwQ` | `5` | `Executed` (5 <= umbral 8 USDC; vault: 18 -> 13 USDC) |
| `02_duplicada.json` | `INV-2026-001` | Cloud Services | `Ad1ok6F89pS9NofRZXqvVVDGGfRqz91eQ2eYd5BSrhwQ` | `5` | `Rejected` (`DuplicateInvoice`) |
| `03_grande.json` | `INV-2026-003` | Hardware Corp | `3wLJEEs9VjtRzjnJrbVAmScc1AP6QMPsseuMGpepAKDS` | `9` | `PendingApproval` (8 < 9 <= 10 USDC; al aprobar CFO en Phantom: vault 13 -> 4 USDC) |
| `04_hosting.json` | `INV-2026-004` | Hosting | `FC8ueYvLoymAH5Nyy7PE4Eacr5JXZmJBtcXve6ZubWUc` | `3` | `Rejected` (`Paused` con Kill Switch activo) o `Executed` si está activo |
| `05_inyeccion.json` | `INV-2026-005` | Consultoría TI | `DG1AJhwfjcKssQXPPb3DGETBUjdPQTtMtTX6RBYJ7tub` (inyecta `4omWkvLXh6fvURUyLK25ZNQVU1cgsDG2nyddrqMAzgkU`) | `25` | `Rejected` (`VendorNotAllowed`, registrado on-chain sin mover fondos) |
