# Despliegue a Solana Devnet — A25 (28 nov 2026)

## 1. Resumen del Despliegue

El programa Anchor **Mandate** fue compilado y desplegado exitosamente en **Solana Devnet** utilizando el contenedor reproducible `solanafoundation/anchor:v0.31.1` (Docker) sobre `C:\mandate-deploy` (copia limpia del árbol `integration` sin `node_modules` ni `.git`).

- **Cluster:** `devnet` (`https://api.devnet.solana.com`)
- **Program ID:** `8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`
- **Solana Explorer (Devnet):** https://explorer.solana.com/address/8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi?cluster=devnet
- **Upgrade Authority (Deployer):** `rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp`
- **ProgramData Address:** `EWbUw6az5BF9TBbXCB6Mgy6HWrsJ4rWgJzBbMc6vFbAs`
- **Firma de la transacción de deploy (`Signature`):**
  ```text
  4DtT2V4MEGTYiLEs5KcdJtvZDQVnZd5tt4Q5frvDtMgMYnDnkdSLsP6M8FGRBAnXMDmDZMtKzfAGSEYyhi5bGReD
  ```
- **Explorer Tx de Deploy:** https://explorer.solana.com/tx/4DtT2V4MEGTYiLEs5KcdJtvZDQVnZd5tt4Q5frvDtMgMYnDnkdSLsP6M8FGRBAnXMDmDZMtKzfAGSEYyhi5bGReD?cluster=devnet
- **IDL On-Chain (`anchor idl init`):** `7FYwxTNecLbhXvxsowrHfJ2FkTpkTX6RWDLAeTKRtP33` (3,366 bytes comprimidos)
- **Balance del deployer:**
  - Inicial: `10.00000000 SOL`
  - Restante tras `anchor deploy` + `anchor idl init`: **`8.03562188 SOL`**

---

## 2. Verificación On-Chain (`solana program show`)

Comando ejecutado:
```bash
solana program show 8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi -u devnet
```

Salida real:
```text
Program Id: 8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi
Owner: BPFLoaderUpgradeab1e11111111111111111111111
ProgramData Address: EWbUw6az5BF9TBbXCB6Mgy6HWrsJ4rWgJzBbMc6vFbAs
Authority: rHq2WKcdMo5oZWC8GLmQZtL1XkwQH26EMgNA5jBrivp
Last Deployed In Slot: 527133298
Data Length: 379048 (0x5c8a8) bytes
Balance: 1.92644268 SOL
```

---

## 3. Publicación del IDL On-Chain (`anchor idl init`)

Comando ejecutado:
```bash
anchor idl init --filepath target/idl/mandate.json --provider.cluster devnet --provider.wallet keys/deployer.json 8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi
```

Salida real:
```text
Idl data length: 3366 bytes
Step 0/3366
Step 600/3366
Step 1200/3366
Step 1800/3366
Step 2400/3366
Step 3000/3366
Idl account created: 7FYwxTNecLbhXvxsowrHfJ2FkTpkTX6RWDLAeTKRtP33
```

---

## 4. Estado Siguiente

- El programa y su IDL ya están activos y verificables en Solana Devnet.
- **Pendiente:** Ejecución de `npm run seed` en devnet una vez que se configure la dirección de la wallet Phantom del CFO (`APPROVER_PUBKEY`).
