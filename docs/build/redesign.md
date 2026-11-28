# Rediseño Frontend Mandate (`apps/web`) — Lenguaje Visual Solana Dark (Auditoría Iteración 1 Completada)

- **Agente**: A29 (Frontend Engineer Senior — Next.js 16 / React 19 / Tailwind v4 / UI-UX & Accesibilidad WCAG 2.2 AA)
- **Rama**: `feat/web-redesign` (worktree `wt-a29` desde `integration`)
- **Alcance**: Rediseño integral de presentación, layout, experiencia móvil del CFO y accesibilidad de `apps/web` inspirado en el lenguaje visual editorial oscuro de `https://solana.com/es`, **sin alterar la lógica de datos** en modo live (`TreasuryProvider`, `PollarShell`, relayer, rutas de API).

---

## 1. Decisiones de Diseño y Tokens Visuales

| Token / Elemento | Valor aplicado | Inspiración / Justificación |
| --- | --- | --- |
| `--bg-primary` | `#0B0A10` | Fondo base negro profundo con matiz violeta oscuro. |
| `--bg-surface` | `#121212` | Superficie principal de tarjetas (`surface-card`) con `backdrop-filter: blur(16px)`. |
| `--bg-elevated` | `#17161F` | Superficie interactiva / hover en tarjetas y drawer móvil. |
| `--text-primary` | `#FFFFFF` | Texto primario de alto contraste (ratio > 18:1 sobre `#0B0A10`). |
| `--text-secondary` | `rgba(255, 255, 255, 0.72)` | Texto secundario editorial (`text-white/70` a `text-white/80`, ratio >= 8.5:1, cumple WCAG 2.2 AA). |
| `--accent-green` | `#55E9AB` | Acento verde neón para acciones aprobadas, indicadores en vivo y foco de teclado (`:focus-visible`). |
| `--accent-purple` | `#9945FF` / Glow `#14001D` | Acento púrpura para gradientes ambientales, insignias de arquitectura Anchor y estados de pausa por política. |
| `--danger` / `--warning` | `#FF5C6C` / `#FFB547` | Semántica de peligro (Kill Switch, rechazos) y advertencia (pendientes de firma CFO en Phantom). |
| Tipografía | `Geist` (`--font-geist-sans`) y `Geist_Mono` (`--font-geist-mono`) vía `next/font/google` | Alternativa libre y optimizada (`display: swap`, CLS 0) a Diatype. |
| Escala tipográfica fluida | `h1` display `clamp(2.25rem, 4.5vw + 1rem, 5.5rem)` (hasta `88px` desktop), `h2` hasta `64px`, `h3` hasta `24px`, peso `500`, tracking `-0.03em` | Jerarquía editorial con tracking negativo (-3%) característica de Solana.com. |
| Botón `.btn-glass` | `background: rgba(255,255,255,0.06)`, `border: 1px solid rgba(255,255,255,0.15)`, `border-radius: 8px` | Acciones secundarias, filtros, enlaces a Solana Explorer y controles de refresco. |
| CTA `.btn-pill-white` | Pastilla blanca `rounded-full`, texto `#0B0A10`, círculo interior oscuro con flecha o contador `#55E9AB` | Acción primaria de alto impacto (conectar Phantom, ir a cola de aprobaciones CFO, retiro SPEI). |
| Header fijo | `fixed inset-x-0 top-0 z-40 h-14` (`56px`) con `bg-[#0B0A10]/85 backdrop-blur-xl` | Barra superior fija de 56 px que permanece anclada en `y = 0` durante el scroll en todas las vistas. |
| Safe-area inferior | `pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]` en `<main>` y `pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]` en la barra móvil | Garantiza que ningún contenido quede oculto detrás de la navegación fija inferior ni del home indicator en móviles. |
| Identidad de marca | Marca propia **Mandate** (monograma `M` en gradiente `#9945FF -> #55E9AB`) + etiqueta discreta `Built on Solana` | Inspiración visual sin usar el logotipo de Solana como identidad propia. |

---

## 2. Correcciones de Auditoría de Claude (Iteración 1 — Puntos 1 a 9)

1. **Barra inferior móvil sin truncamiento (320px / 360px / 390px)**:
   - Se actualizaron las 4 pestañas de la barra inferior en `AppShell.tsx` a **icono SVG + etiqueta corta** (`Panel`, `Aprobar`, `Cobros`, `Guía`) con `min-h-[46px]` y `whitespace-nowrap`.
   - Verificado en `320px` (`67.75px × 46px` por botón) y `360px` (`77.75px × 46px` por botón) con **0 truncamientos**.
2. **Objetivos táctiles `>= 44px` en móvil (`<= 430px`)**:
   - Botón menú hamburguesa: `h-11 w-11` (`44 × 44 px`).
   - Enlace del logo Mandate: `min-h-[44px]` (`100.56 × 44 px`).
   - Pestañas del Kill Switch (`Empresa` / `Departamento` / `Agente`): `min-h-[44px]` (`95.66 × 44 px`).
   - Chips de filtro de pagos (`Todos` / `Pendientes` / `Ejecutados` / `Rechazados`): `min-h-[44px]` (`83–118 × 44 px`).
   - Botones `Explorer ↗` en `/proveedor` y en tarjetas móviles de `PaymentsTable`: `min-h-[44px]` (`88.67 × 44 px`).
   - Enlace `Abrir Panel CFO` en `/video/intro` y badge en `/video/cierre`: `min-h-[44px]` (`138.31 × 44 px`).
3. **Estados deshabilitados, motivos visibles en touch y CTA `Conectar Phantom`**:
   - Cuando un botón de acción (`Aprobar`, `Rechazar`, `Pausar ahora`) está `disabled` (por ejemplo, en modo on-chain sin wallet o mientras se firma), aplica `cursor-not-allowed border-white/10 bg-white/[0.04] text-white/40 opacity-50 grayscale`, diferenciándose claramente del estado activo.
   - Se muestra texto explicativo visible debajo/junto a los botones (sin depender del atributo `title`, que no se ve en pantallas táctiles).
   - Se agregó el CTA primario `ConnectPhantomCta` (`Conectar Phantom`) dentro del aviso de `/aprobar` y dentro del aviso del `KillSwitch`.
4. **Modo Demo interactivo sin wallet (`role="alertdialog"`, foco atrapado, `Escape` y etiqueta `Simulado`)**:
   - Cuando `!isOnchain` (Modo Demo), tanto el **Kill Switch** como **Aprobar / Rechazar** en `/aprobar` pueden demostrarse sin wallet conectada.
   - Ambos abren un diálogo de confirmación accesible con `role="alertdialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, **focus trap** con `Tab` / `Shift+Tab`, cierre con `Escape` y **retorno automático del foco** al botón que abrió el diálogo (`focusReturnedToTrigger: true`).
   - El diálogo y el banner de resultado muestran la insignia explícita **`Simulado`**. En modo live (`isOnchain === true`), la lógica sigue exigiendo firma real con Phantom vía Pollar SIWS.
5. **Datos mock (`lib/mock.ts`) alineados con el perfil devnet (`scripts/seed-output.json` y `apps/agent/invoices-devnet`)**:
   - **Vault**: `18.00 USDC`, **Umbral CFO**: `8 USDC`, **Presupuesto por departamento (`infra`, `marketing`)**: `20.00 USDC`, **Límites de agente**: `10 USDC/tx` y `20 USDC/día`.
   - **5 facturas exactas de la historia del demo**:
     1. `INV-2026-001` · `Cloud Services` · `5.00 USDC` · `Executed`
     2. `INV-2026-001` · `Cloud Services` · `5.00 USDC` · `Rejected` (`DuplicateInvoice` — Factura duplicada / PDA existente)
     3. `INV-2026-003` · `Hardware Corp` · `9.00 USDC` · `PendingApproval` (supera umbral automático de 8 USDC)
     4. `INV-2026-004` · `Hosting` · `3.00 USDC` · `Executed`
     5. `INV-2026-005` · `Consultoría TI` · `25.00 USDC` · `Rejected` (`VendorNotAllowed` — intento de prompt injection detenido on-chain)
6. **Copy para usuario final en `/proveedor` (notas técnicas movidas a docs)**:
   - Se eliminaron las referencias técnicas a `NEXT_PUBLIC_POLLAR_API_KEY` y `RampWidget` de la interfaz de usuario en `VendorPortal.tsx` y `/como-funciona`.
   - Nota técnica documentada aquí: para activar la sesión en vivo de Pollar y el componente `RampWidget` de `@pollar/react` en entornos locales, se configura `NEXT_PUBLIC_POLLAR_API_KEY=pub_testnet_...` en `apps/web/.env.local`.
7. **Tipado estricto en `lib/server/relayer.ts` y `eslint.config.mjs` intacto**:
   - Se restauró `eslint.config.mjs` sin desactivar `@typescript-eslint/no-explicit-any`.
   - En `apps/web/lib/server/relayer.ts` (línea 372) se tipó explícitamente `program.account` como `Record<string, { fetch: (pk: PublicKey) => Promise<{ status: unknown; reason: unknown }> }>`.
8. **Padding inferior seguro con `env(safe-area-inset-bottom)`**:
   - `<main>` usa `pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-16` y la barra fija inferior usa `pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]`.
9. **37 capturas actualizadas incluyendo `1024px` en todas las páginas**:
   - Guardadas en `docs/informe/capturas-redesign/` para `360`, `390`, `390-drawer`, `768`, `1024`, `1280` y `1920` px en las 6 rutas.

---

## 3. Matriz de Evidencia Visual (`docs/informe/capturas-redesign/`)

| Página | `360px` | `390px` | `768px` | `1024px` | `1280px` | `1920px` |
| --- | --- | --- | --- | --- | --- | --- |
| `/` (Panel CFO) | `home-360.png` | `home-390.png` + `home-390-drawer.png` | `home-768.png` | `home-1024.png` | `home-1280.png` | `home-1920.png` |
| `/aprobar` (Móvil CFO) | `aprobar-360.png` | `aprobar-390.png` | `aprobar-768.png` | `aprobar-1024.png` | `aprobar-1280.png` | `aprobar-1920.png` |
| `/como-funciona` | `como-funciona-360.png` | `como-funciona-390.png` | `como-funciona-768.png` | `como-funciona-1024.png` | `como-funciona-1280.png` | `como-funciona-1920.png` |
| `/proveedor` | `proveedor-360.png` | `proveedor-390.png` | `proveedor-768.png` | `proveedor-1024.png` | `proveedor-1280.png` | `proveedor-1920.png` |
| `/video/intro` | `video-intro-360.png` | `video-intro-390.png` | `video-intro-768.png` | `video-intro-1024.png` | `video-intro-1280.png` | `video-intro-1920.png` |
| `/video/cierre` | `video-cierre-360.png` | `video-cierre-390.png` | `video-cierre-768.png` | `video-cierre-1024.png` | `video-cierre-1280.png` | `video-cierre-1920.png` |
