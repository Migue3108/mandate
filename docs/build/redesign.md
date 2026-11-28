# Rediseño Frontend Mandate (`apps/web`) — Lenguaje Visual Solana Dark

- **Agente**: A29 (Frontend Engineer Senior — Next.js 16 / React 19 / Tailwind v4 / UI-UX & Accesibilidad WCAG 2.2 AA)
- **Rama**: `feat/web-redesign` (worktree `wt-a29` desde `integration`)
- **Alcance**: Rediseño integral de presentación, layout, experiencia móvil del CFO y accesibilidad de `apps/web` inspirado en el lenguaje visual editorial oscuro de `https://solana.com/es`, **sin alterar la lógica de datos** (`TreasuryProvider`, `PollarShell`, relayer, rutas de API).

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
| Identidad de marca | Marca propia **Mandate** (monograma `M` en gradiente `#9945FF -> #55E9AB`) + etiqueta discreta `Built on Solana` | Inspiración visual sin usar el logotipo de Solana como identidad propia. |

---

## 2. Arquitectura de UX por Página

1. **`/` — Panel CFO (`CfoDashboard`, `BudgetCard`, `KillSwitch`, `PaymentsTable`)**:
   - Hero ejecutivo con gradiente sutil púrpura-verde, estado de red (`Solana devnet` / `Localnet`), CTA en pastilla blanca con contador de pendientes y acceso a arquitectura.
   - Grid de 4 KPIs ejecutivos: Vault USDC, Consumo diario acumulado, Retenidos para el CFO y Bloqueos por política.
   - **Kill Switch**: control por pestañas (`Empresa`, `Departamento`, `Agente`), estilo de peligro con borde `#FF5C6C`, nota de herencia de pausa y modal de confirmación explícita (`role="dialog"`, `aria-modal="true"`, cierre con `Escape`).
   - **Presupuestos por departamento**: tarjetas con barra de progreso en gradiente `#9945FF -> #55E9AB` (o `#FFB547` / `#FF5C6C` al acercarse al límite) e insignia de estado (`Activo` / `Pausado`).
   - **Auditoría de pagos (`PaymentsTable`)**: filtros con contadores, estado skeleton de carga, estado vacío con botón de restauración, **tarjetas apiladas en móvil (`< 768px`)** y **tabla completa en escritorio (`>= 768px`)**.

2. **`/aprobar` — Vista Móvil del CFO (`ApprovalQueue`)**:
   - Diseñada **mobile-first** para operación con una mano desde el celular (`360px` / `390px`).
   - Barra superior de **Estado de Firma en Phantom (Pollar SIWS)** que indica claramente si hay wallet externa lista para firmar instrucciones Anchor (`LISTO PARA FIRMAR` vs `SIN WALLET EXTERNA`).
   - Tarjetas de factura con monto destacado en caja oscura (`SPL · USDC`), selector de motivo de rechazo on-chain y botones **Rechazar / Aprobar de `48px` de altura (`>= 44px`)**.
   - Paso de **confirmación clara in-card** antes de invocar `approvePayment` o `rejectPayment` en Phantom, evitando toques accidentales.

3. **`/como-funciona` — Arquitectura y Ecosistema Pollar**:
   - Flujo verificable en 4 pasos (`01 Agente solicita`, `02 Programa decide`, `03 CFO aprueba`, `04 Proveedor cobra`) y grid de los 5 puntos de integración de Pollar (`Login por correo`, `Phantom vía SIWS`, `sendPayment patrocinado`, `MCP de saldo`, `RampWidget MXN/SPEI`).

4. **`/proveedor` — Portal de Proveedores (`VendorPortal`)**:
   - Inicio de sesión por correo con wallet Solana gestionada por Pollar, aviso claro de red para la rampa SPEI/MXN en devnet vs mainnet y listado de liquidaciones SPL-USDC con enlace a Solana Explorer.

5. **`/video/intro` y `/video/cierre` — Placas de Presentación**:
   - Adaptadas al sistema de diseño oscuro (`#0B0A10`, `#121212`, `#55E9AB`, `#9945FF`), completamente responsivas desde `360px` hasta `1920px` sin desbordamiento horizontal.

---

## 3. Checklist de Responsividad y Accesibilidad (WCAG 2.2 AA) con Evidencia

### 3.1 Responsividad por Breakpoint (`360`, `390`, `768`, `1024`, `1280`, `1920` px)

Verificado en navegador real sobre `http://localhost:3000`:

| Ruta | `360px` | `390px` | `768px` | `1024px` | `1280px` | `1920px` | Scroll Horizontal (`scrollWidth > innerWidth`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | OK (Cards) | OK (Cards + Drawer) | OK (Table) | OK (Table) | OK (Table) | OK (Table) | **0 px** (`false` en todos) |
| `/aprobar` | OK (Btns 48px) | OK (Btns 48px) | OK | OK | OK | OK | **0 px** (`false` en todos) |
| `/como-funciona` | OK (1 col) | OK (1 col) | OK (2 col) | OK (2-3 col) | OK (2-3 col) | OK (2-3 col) | **0 px** (`false` en todos) |
| `/proveedor` | OK (1 col) | OK (1 col) | OK (2 col) | OK (2 col) | OK (2 col) | OK (2 col) | **0 px** (`false` en todos) |
| `/video/intro` | OK | OK | OK | OK | OK | OK | **0 px** (`false` en todos) |
| `/video/cierre` | OK | OK | OK | OK | OK | OK | **0 px** (`false` en todos) |

### 3.2 Checklist WCAG 2.2 AA

- [x] **Idioma del documento**: `<html lang="es">` en `apps/web/app/layout.tsx`.
- [x] **Contraste de color**:
  - Texto blanco `#FFFFFF` sobre `#0B0A10` / `#121212` -> **> 18:1** (AAA).
  - Texto secundario `rgba(255,255,255,0.72)` sobre `#0B0A10` -> **~9.8:1** (AA/AAA).
  - Acento verde `#55E9AB` sobre `#0B0A10` -> **~12.4:1** (AAA); texto `#0B0A10` sobre botón `#55E9AB` -> **~12.4:1** (AAA).
- [x] **Estado con Color + Icono + Texto**:
  - `StatusBadge.tsx` incluye icono SVG (`✓` Ejecutado, `✕` Rechazado, `⏱` Pendiente de aprobación) + color semántico + etiqueta en español.
  - `PaymentsTable.tsx` muestra el motivo específico de rechazo (`VendorNotAllowed`, `OverPerTxLimit`, `OverDailyLimit`, `OutsideHours`, `Paused`, `InsufficientBudget`) tanto en lenguaje natural como en código de política.
- [x] **Tamaño de objetivo táctil (WCAG 2.5.8 / Mobile CFO)**:
  - En `/aprobar` (`390px`), los botones `Rechazar` y `Aprobar` miden **`150.5px × 48px`** (`>= 44px`).
  - La barra inferior móvil tiene botones con `min-h-[44px]` (`44px` medidos).
- [x] **Navegación por teclado y Focus visible**:
  - Regla global `:focus-visible { outline: 2px solid #55E9AB; outline-offset: 2px; }`.
  - Enlace `"Saltar al contenido principal"` (`sr-only focus:not-sr-only`) al inicio de `AppShell`.
  - Menú móvil (`aria-expanded`, `aria-controls="mobile-nav-drawer"`) y modal de Kill Switch (`role="dialog"`, `aria-modal="true"`) cerrables con tecla `Escape`.
- [x] **Movimiento reducido**:
  - Soporte `@media (prefers-reduced-motion: reduce)` en `apps/web/app/globals.css` que desactiva animaciones y transiciones.

---

## 4. Capturas de Evidencia

Las capturas tomadas en el navegador se encuentran en `docs/informe/capturas-redesign/`:

- `home-360.png`, `home-390.png`, `home-390-drawer.png`, `home-768.png`, `home-1280.png`, `home-1920.png`
- `aprobar-360.png`, `aprobar-390.png`, `aprobar-768.png`, `aprobar-1280.png`, `aprobar-1920.png`
- `como-funciona-360.png`, `como-funciona-390.png`, `como-funciona-768.png`, `como-funciona-1280.png`, `como-funciona-1920.png`
- `proveedor-360.png`, `proveedor-390.png`, `proveedor-768.png`, `proveedor-1280.png`, `proveedor-1920.png`
- `video-intro-360.png`, `video-intro-390.png`, `video-intro-768.png`, `video-intro-1280.png`, `video-intro-1920.png`
- `video-cierre-360.png`, `video-cierre-390.png`, `video-cierre-768.png`, `video-cierre-1280.png`, `video-cierre-1920.png`
