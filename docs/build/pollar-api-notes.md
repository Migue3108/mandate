# Notas de API de Pollar (A32 — `feat/pollar-deep`)

Documento de referencia con las firmas exactas verificadas en las definiciones de tipos instaladas (`@pollar/core@^0.12.0` y `@pollar/react@^0.12.0`) y en la documentación oficial de Server API (`pollar-docs/docs/(latest)/sdk-reference/server-api.md`).

---

## 1. Envío patrocinado en Solana (`sendPayment`)

### `@pollar/core/dist/index.d.ts`

- **`SendPaymentParams`** (líneas 17186–17213):
  ```ts
  type SendPaymentParams = {
      chain?: 'STELLAR' | undefined;
      destination: string;
      /** Decimal string, e.g. "1.5". */
      amount: string;
      asset: {
          type: 'native';
      } | {
          type: 'credit_alphanum4' | 'credit_alphanum12';
          code: string;
          issuer: string;
      };
      options?: TxBuildBody['options'];
  } | {
      chain: 'SOLANA';
      destination: string;
      /** Integer base units: lamports for SOL, the mint's smallest unit for SPL. */
      amount: string;
      /** Omit for native SOL; otherwise the SPL mint to transfer. */
      mint?: string | null;
      options?: undefined;
  } | {
      chain: 'POLYGON';
      destination: string;
      /** Integer base units: wei for POL, the token's smallest unit for an ERC-20. */
      amount: string;
      /** Omit for native POL; otherwise the ERC-20 contract to transfer (named `mint` like Solana's). */
      mint?: string | null;
      options?: undefined;
  };
  ```

- **`SubmitOutcome`** (líneas 17214–17233):
  ```ts
  type SubmitOutcome = {
      status: 'success';
      hash: string;
      buildData?: TxBuildContent;
  } | {
      status: 'pending';
      hash: string;
      buildData?: TxBuildContent;
  } | {
      status: 'cosign_pending';
      request: CosignRequest;
      buildData?: TxBuildContent;
  } | {
      status: 'error';
      hash?: string;
      details?: string;
      resultCode?: string;
      code?: string;
      message?: string;
      buildData?: TxBuildContent;
  };
  ```

- **`PollarClient.sendPayment`** (línea 19272):
  ```ts
  sendPayment(params: SendPaymentParams): Promise<SubmitOutcome>;
  ```
  - En wallets embebidas (`custody: 'internal'` / `'smart'`), ejecuta el envío en una sola llamada de servidor. Cuando el token está patrocinado en la app (USDC devnet `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`), la GAS wallet de la app cubre el fee de red en Solana (`sponsored?: boolean` en `WalletBalanceRecord`, línea 17458).
  - En wallets externas conectadas por SIWS (`custody: 'external'`), compila en `/tx/build`, firma con el adaptador y envía por `/tx/submit` agregando la firma del sponsor.

### `@pollar/react/dist/index.d.ts`

- **`PollarContextValue`** (líneas 21, 121–125, 277):
  ```ts
  interface PollarContextValue {
      // ...
      sendPayment: (params: SendPaymentParams) => Promise<SubmitOutcome>;
      walletBalance: WalletBalanceState;
      refreshWalletBalance: () => Promise<void>;
  }
  declare function usePollar(): PollarContextValue;
  ```

---

## 2. Pollar Server API (`POLLAR_SECRET_KEY`)

Fuente verificada: `pollar-docs/docs/(latest)/sdk-reference/server-api.md`.

- **Base URL:** `https://server.api.pollar.xyz/v3`
- **Autenticación:** header `x-pollar-api-key: sec_testnet_...` (solo en servidor; nunca en cliente).
- **Envelope de respuesta:**
  - Éxito: `{ "content": <data>, "code": "<SUCCESS_CODE>", "success": true }`
  - Error: `{ "code": "<ERROR_CODE>", "success": false }`
- **Endpoint usado (`GET /v3/wallets`):**
  - Lista las wallets registradas en la app en tres arreglos: `appWallets` (funding, gas, distribution), `sdkWallets` (wallets embebidas de usuarios creadas por Pollar) y `externalWallets` (wallets conectadas por usuarios vía SIWS/SEP-10).
  - Cada fila contiene `id`, `network`, `public_key`, `created_at` y metadatos por origen.
  - Código de respuesta: `SERVER_WALLETS_LIST`.
- **Integración en Mandate:**
  - `apps/web/lib/server/pollar-server.ts` → `lookupAppWallet(address)` consulta `GET /v3/wallets` con `POLLAR_SECRET_KEY` (con caché de 30 s y timeout de 6 s) y verifica si la clave pública de un proveedor pertenece a `sdkWallets`, `externalWallets` o `appWallets` de la app.
  - `apps/web/app/api/pollar/wallet-status/route.ts` → `GET /api/pollar/wallet-status?address=<pubkey>` valida la pubkey con `parsePubkey` y devuelve `{ address, registered, source }` sin exponer detalles internos ni la llave secreta.
  - `apps/web/components/VendorWalletCheck.tsx` → insignia en la cola de aprobación del CFO (`ApprovalQueue.tsx`) que muestra si la wallet destino del proveedor está registrada en la app de Pollar.
