# UI Polish & Copywriting (`apps/web`) — Agente A35

- **Agente**: A35 (Senior Product Designer + Frontend Engineer — Next.js 16 / Tailwind v4 / UX Writing / WCAG 2.2 AA)
- **Rama**: `feat/ui-polish` (worktree `wt-a35` desde `integration`)
- **Objetivo**: Presentar Mandate como un producto corporativo limpio, conciso y listo para jueces, eliminando exceso de texto, jerga técnica y redundancias, y priorizando la jerarquía visual del CFO.

---

## 1. Cambios de Navegación (`components/AppShell.tsx`)

1. **Guía (`Cómo funciona`) solo en el menú hamburguesa (desktop y móvil)**:
   - Se eliminó `/como-funciona` de la barra de navegación superior de escritorio y de la barra fija inferior móvil.
   - El botón del menú hamburguesa (`h-11 w-11`, `44×44px`) ahora está disponible tanto en desktop como en móvil y despliega el menú con las 4 vistas (`Panel CFO`, `Aprobar pagos`, `Cobros`, `Cómo funciona`).
2. **Barra inferior móvil de 3 ítems (`grid-cols-3`)**:
   - Ahora contiene únicamente **Panel**, **Aprobar** (con badge de pendientes) y **Cobros**, con `min-h-[46px]` y holgura suficiente en `360px` y `390px` sin truncamiento.
3. **Rutas `/video/*`**:
   - No aparecen en ningún menú de navegación y siguen renderizando limpias sin `AppShell`.

---

## 2. Jerarquía Visual del Panel CFO (`components/CfoDashboard.tsx`)

1. **Hero compacto (Título + 1 línea `<= 90` caracteres + CTA)**:
   - Título: `Tesorería corporativa`
   - Línea de apoyo (67 caracteres): `Control de presupuestos y pagos de agentes con límites automáticos.`
   - CTA primario único: `Aprobar pagos` con contador de pendientes.
2. **Orden de secciones**:
   1. **KPIs ejecutivos arriba** (4 tarjetas concisas: `Vault`, `Gastado hoy`, `Pendientes`, `Bloqueados`).
   2. **Pendientes de aprobar** (vista rápida de facturas retenidas `> 8.00 USDC` con acceso directo a `Revisar y firmar`).
   3. **Presupuestos** (tarjetas por área con barra de progreso, disponible y gasto hoy).
   4. **Pagos** (tabla y tarjetas móviles de historial con filtro por estado y enlace al recibo).
   5. **Interruptor de emergencia (Kill Switch)** al pie del panel.

---

## 3. Lista de Textos Eliminados y Cambiados

| Archivo | Texto anterior (eliminado / largo / jerga) | Texto nuevo (conciso / lenguaje CFO, `<= 90` chars) |
| --- | --- | --- |
| `components/AppShell.tsx` | Badge en header `Built on Solana` (duplicado con footer) + subtítulo `Tesorería para Agentes IA` | *(Eliminado del header; conservado solo una vez en el footer de escritorio)* |
| `components/AppShell.tsx` | `· On-chain` / `· Simulado` | `· En vivo` / `· Demo` |
| `components/AppShell.tsx` | Footer: `Anchor Vault PDA · Pollar SIWS & MCP` | *(Eliminado; solo queda badge `Built on Solana`)* |
| `components/CfoDashboard.tsx` | Badge: `Vault Anchor PDA · Sin custodia en el agente` | *(Eliminado)* |
| `components/CfoDashboard.tsx` | Título: `Tesorería autónoma con reglas on-chain.` + párrafo de 218 caracteres + botón secundario `Arquitectura` | Título: `Tesorería corporativa` + 1 línea (`Control de presupuestos y pagos de agentes con límites automáticos.`, 67 chars) + CTA `Aprobar pagos` |
| `components/CfoDashboard.tsx` | KPIs: `Vault USDC (On-Chain)` / `Consumo diario acumulado` / `Retenidos para el CFO` (`Superan umbral automático · Firma Phantom`) / `Bloqueos por política` (`Ataques o excesos detenidos on-chain`) | KPIs: `Vault` (`Activo`/`Pausado`) / `Gastado hoy` (`Límite: $40.00 USDC`) / `Pendientes` (`Requieren firma del CFO`) / `Bloqueados` (`Fuera de política`) |
| `components/CfoDashboard.tsx` | `Presupuestos por departamento` — `Límites periódicos y topes diarios controlados por cuentas PDA en Solana.` | `Presupuestos` — `Cupo disponible y gasto diario por área.` (41 chars) |
| `components/BudgetCard.tsx` | `agente IA asignado` / `Disponible del periodo` / `Consumo diario` | `agente` / `Disponible` / `Gasto hoy` |
| `components/PaymentsTable.tsx` | `Auditoría de pagos de agentes` + badge `Sync 5 s` + `Registro inmutable de solicitudes evaluadas por el programa Anchor: ejecutadas, bloqueadas con motivo o escaladas al CFO.` | `Pagos` — `Historial de facturas procesadas, retenidas y bloqueadas.` (57 chars) |
| `components/PaymentsTable.tsx` | `Rechazado por política on-chain` + `Código: DuplicateInvoice` / `Retenido · Requiere firma CFO en Phantom` / `Dentro de política` / Columna `Evaluación On-Chain` / Botón `PDA` o `Tx` | Motivo directo (`Factura duplicada (PDA existente)`, `Proveedor no autorizado en lista blanca`) / `Requiere firma del CFO` / `Autorizado` / Columna `Motivo` / Botón `Ver ↗` (`Recibo ↗` en móvil) |
| `app/aprobar/page.tsx` | Badge `Autorización Móvil CFO · Phantom SIWS` + `Aprobar pagos retenidos` + `Revisa desde tu celular las facturas que superan el umbral automático y firma en un toque con Phantom.` | `Aprobar pagos` — `Autoriza o rechaza pagos que superan el límite automático.` (58 chars) |
| `app/proveedor/page.tsx` | Badge `Portal de Proveedores · Pollar` + `Cobros y retiros del proveedor` + párrafo de 188 caracteres | `Portal de proveedores` — `Consulta facturas liquidadas en USDC y retira a tu banco por SPEI.` (66 chars) |
| `components/VendorPortal.tsx` | Badges `Wallet Solana embebida · @pollar/react`, `Acceso por correo · Wallet sin frases semilla`, párrafos largos con `sendPayment` y `Circle CCTP` | `Accede con tu correo` — `Recibe pagos en USDC y transfiere sin comisiones de red.` (56 chars) + aviso SPEI en 1 línea (`Modo de prueba: la cotización SPEI/MXN es informativa en devnet.`) |
| `components/SendUsdcForm.tsx` | `Enviar USDC` — `Sin SOL: Pollar patrocina la comisión de red del envío.` + badge `Fees patrocinados` | `Transferir USDC` — `Envío directo sin costo de comisión para el proveedor.` (54 chars) + badge `Sin comisión` |
| `app/como-funciona/page.tsx` | Párrafos largos sobre endpoints `POST /api/payments/build`, `sha256(invoice_id)`, `@pollar/solana-wallet-standard-adapter`, `pollar.signSolanaTransaction(base64)` | Guía esencial en 4 pasos numerados (`01 Agente solicita`, `02 Reglas verifican`, `03 CFO autoriza`, `04 Proveedor cobra`) y 5 tarjetas breves de integración Pollar |

---

## 4. Verificación de Estándares y Evidencia

- **Linter y Build**:
  - `npm run lint` → `exit 0`
  - `npm run build` → `exit 0`
- **Auditoría Responsiva y Accesibilidad (WCAG 2.2 AA)**:
  - `0` overflow horizontal en `360px`, `390px`, `768px`, `1024px`, `1280px` y `1920px`.
  - Objetivos táctiles `>= 44px` en móvil (`h-11 w-11` en menú hamburguesa, `min-h-[46px]` en barra inferior de 3 ítems, `min-h-[44px]` en botones y filtros).
  - Contraste AA, `:focus-visible` con anillo `#55E9AB` y soporte `prefers-reduced-motion` preservados en `app/globals.css`.
- **Capturas Antes / Después (`docs/informe/capturas-polish/`)**:
  - `/` (`390px` y `1280px`): `home-390-antes.png`, `home-390-despues.png`, `home-1280-antes.png`, `home-1280-despues.png`
  - `/aprobar` (`390px` y `1280px`): `aprobar-390-antes.png`, `aprobar-390-despues.png`, `aprobar-1280-antes.png`, `aprobar-1280-despues.png`
  - `/proveedor` (`390px` y `1280px`): `proveedor-390-antes.png`, `proveedor-390-despues.png`, `proveedor-1280-antes.png`, `proveedor-1280-despues.png`
