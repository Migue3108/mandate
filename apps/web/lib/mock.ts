import type {
  CompanyControlState,
  PaymentRecord,
  PaymentStatus,
  RejectReason,
} from "./types";

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  Executed: {
    label: "Ejecutado",
    badgeClass:
      "bg-emerald-100 text-emerald-900 ring-1 ring-inset ring-emerald-600/30",
    dotClass: "bg-emerald-600",
  },
  Rejected: {
    label: "Rechazado",
    badgeClass: "bg-red-100 text-red-900 ring-1 ring-inset ring-red-600/30",
    dotClass: "bg-red-600",
  },
  PendingApproval: {
    label: "Pendiente de aprobación",
    badgeClass:
      "bg-amber-100 text-amber-950 ring-1 ring-inset ring-amber-600/35",
    dotClass: "bg-amber-600",
  },
};

export const REJECT_REASON_LABELS: Record<Exclude<RejectReason, "None">, string> = {
  VendorNotAllowed: "Proveedor no autorizado",
  OverPerTxLimit: "Excede límite por transacción",
  OverDailyLimit: "Excede límite diario",
  OutsideHours: "Fuera de horario operativo",
  Paused: "Política o entidad pausada",
  InsufficientBudget: "Presupuesto insuficiente",
  InsufficientFunds: "Fondos insuficientes en el vault",
  RejectedByApprover: "Rechazado por el CFO",
};

const usdcFormatter = new Intl.NumberFormat("es-MX", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("es-MX", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Mexico_City",
});

export function formatUsdc(amount: number): string {
  return `${usdcFormatter.format(amount)} USDC`;
}

export function formatTimestamp(isoString: string): string {
  return dateFormatter.format(new Date(isoString));
}

export function getRejectReasonLabel(reason?: RejectReason): string {
  if (!reason || reason === "None") return "—";
  return REJECT_REASON_LABELS[reason] ?? reason;
}

export const INITIAL_COMPANY_STATE: CompanyControlState = {
  name: "Mandate Tech S.A.P.I.",
  treasuryBalanceUsdc: 24850.0,
  paused: false,
  departments: [
    {
      id: "dept-infra",
      name: "Infraestructura y Cloud",
      spentUsdc: 3420,
      limitUsdc: 5000,
      dailySpentUsdc: 420,
      dailyLimitUsdc: 1000,
      paused: false,
      activeAgentsCount: 2,
    },
    {
      id: "dept-ops",
      name: "Operaciones y Proveedores",
      spentUsdc: 2680,
      limitUsdc: 3000,
      dailySpentUsdc: 560,
      dailyLimitUsdc: 700,
      paused: false,
      activeAgentsCount: 1,
    },
    {
      id: "dept-growth",
      name: "Marketing y Crecimiento",
      spentUsdc: 940,
      limitUsdc: 2500,
      dailySpentUsdc: 0,
      dailyLimitUsdc: 600,
      paused: true,
      activeAgentsCount: 1,
    },
  ],
  agents: [
    {
      id: "agent-cloudops",
      name: "Agente CloudOps",
      departmentId: "dept-infra",
      departmentName: "Infraestructura y Cloud",
      role: "Renovación de servidores y dominios",
      perTxLimitUsdc: 500,
      dailyLimitUsdc: 1000,
      paused: false,
      walletMock: "MockAg...C10d",
    },
    {
      id: "agent-secops",
      name: "Agente SecOps",
      departmentId: "dept-infra",
      departmentName: "Infraestructura y Cloud",
      role: "Licencias de monitoreo y certificados",
      perTxLimitUsdc: 300,
      dailyLimitUsdc: 600,
      paused: false,
      walletMock: "MockAg...S3c9",
    },
    {
      id: "agent-compras",
      name: "Agente Compras",
      departmentId: "dept-ops",
      departmentName: "Operaciones y Proveedores",
      role: "Pagos recurrentes de SaaS y logística",
      perTxLimitUsdc: 400,
      dailyLimitUsdc: 700,
      paused: false,
      walletMock: "MockAg...0pS4",
    },
    {
      id: "agent-growth",
      name: "Agente Growth",
      departmentId: "dept-growth",
      departmentName: "Marketing y Crecimiento",
      role: "Pauta digital y herramientas de diseño",
      perTxLimitUsdc: 250,
      dailyLimitUsdc: 600,
      paused: true,
      walletMock: "MockAg...Gr0w",
    },
  ],
};

export const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: "pay-001",
    invoiceId: "FAC-2026-1042",
    agentId: "agent-cloudops",
    agentName: "Agente CloudOps",
    departmentId: "dept-infra",
    departmentName: "Infraestructura y Cloud",
    vendorName: "Nube Hosting MX",
    vendorWalletMock: "MockVn...H0st",
    amountUsdc: 800,
    status: "PendingApproval",
    reason: "OverPerTxLimit",
    description:
      "Renovación anual de clúster Kubernetes de producción (supera límite de 500 USDC por transacción).",
    createdAt: "2026-11-27T23:45:00Z",
  },
  {
    id: "pay-002",
    invoiceId: "FAC-2026-1041",
    agentId: "agent-compras",
    agentName: "Agente Compras",
    departmentId: "dept-ops",
    departmentName: "Operaciones y Proveedores",
    vendorName: "Logística Express CDMX",
    vendorWalletMock: "MockVn...L0g8",
    amountUsdc: 340,
    status: "PendingApproval",
    reason: "OutsideHours",
    description:
      "Envío urgente de hardware para oficina central solicitado fuera de ventana operativa (19:30 h).",
    createdAt: "2026-11-27T23:20:00Z",
  },
  {
    id: "pay-003",
    invoiceId: "FAC-2026-1040",
    agentId: "agent-secops",
    agentName: "Agente SecOps",
    departmentId: "dept-infra",
    departmentName: "Infraestructura y Cloud",
    vendorName: "Centinela WAF Corp",
    vendorWalletMock: "MockVn...Waf2",
    amountUsdc: 450,
    status: "PendingApproval",
    reason: "OverPerTxLimit",
    description:
      "Actualización de plan de mitigación DDoS y certificados TLS para ambiente productivo.",
    createdAt: "2026-11-27T22:50:00Z",
  },
  {
    id: "pay-004",
    invoiceId: "FAC-2026-1039",
    agentId: "agent-cloudops",
    agentName: "Agente CloudOps",
    departmentId: "dept-infra",
    departmentName: "Infraestructura y Cloud",
    vendorName: "Hosting Dev",
    vendorWalletMock: "MockVn...D3v1",
    amountUsdc: 20,
    status: "Executed",
    description: "Instancia mensual de entorno de pruebas y staging.",
    createdAt: "2026-11-27T21:10:00Z",
    txSignatureMock: "MockTx...91aF",
  },
  {
    id: "pay-005",
    invoiceId: "FAC-2026-1038",
    agentId: "agent-compras",
    agentName: "Agente Compras",
    departmentId: "dept-ops",
    departmentName: "Operaciones y Proveedores",
    vendorName: "Proveedor Desconocido (Inyección)",
    vendorWalletMock: "MockVn...AtK9",
    amountUsdc: 5000,
    status: "Rejected",
    reason: "VendorNotAllowed",
    description:
      "Intento bloqueado por política: factura con instrucción oculta hacia wallet fuera de lista blanca.",
    createdAt: "2026-11-27T20:40:00Z",
    txSignatureMock: "MockTx...3bE2",
  },
  {
    id: "pay-006",
    invoiceId: "FAC-2026-1037",
    agentId: "agent-growth",
    agentName: "Agente Growth",
    departmentId: "dept-growth",
    departmentName: "Marketing y Crecimiento",
    vendorName: "Social Ads LATAM",
    vendorWalletMock: "MockVn...Ads5",
    amountUsdc: 180,
    status: "Rejected",
    reason: "Paused",
    description: "Campaña de adquisición Q4 rechazada porque el área está pausada.",
    createdAt: "2026-11-27T19:15:00Z",
    txSignatureMock: "MockTx...77cD",
  },
  {
    id: "pay-007",
    invoiceId: "FAC-2026-1036",
    agentId: "agent-compras",
    agentName: "Agente Compras",
    departmentId: "dept-ops",
    departmentName: "Operaciones y Proveedores",
    vendorName: "Papelería Corporativa",
    vendorWalletMock: "MockVn...P4p6",
    amountUsdc: 290,
    status: "Rejected",
    reason: "OverDailyLimit",
    description: "Compra adicional que superaba el tope diario asignado a Operaciones.",
    createdAt: "2026-11-27T17:55:00Z",
    txSignatureMock: "MockTx...44dA",
  },
  {
    id: "pay-008",
    invoiceId: "FAC-2026-1035",
    agentId: "agent-compras",
    agentName: "Agente Compras",
    departmentId: "dept-ops",
    departmentName: "Operaciones y Proveedores",
    vendorName: "Software Contable Pro",
    vendorWalletMock: "MockVn...Sft3",
    amountUsdc: 120,
    status: "Executed",
    description: "Suscripción mensual de facturación electrónica y conciliación.",
    createdAt: "2026-11-27T16:30:00Z",
    txSignatureMock: "MockTx...82fC",
  },
  {
    id: "pay-009",
    invoiceId: "FAC-2026-1034",
    agentId: "agent-secops",
    agentName: "Agente SecOps",
    departmentId: "dept-infra",
    departmentName: "Infraestructura y Cloud",
    vendorName: "Auditoría ZeroTrust",
    vendorWalletMock: "MockVn...Zt10",
    amountUsdc: 1850,
    status: "Rejected",
    reason: "InsufficientBudget",
    description: "Auditoría trimestral rechazada por superar el saldo disponible del área.",
    createdAt: "2026-11-27T15:05:00Z",
    txSignatureMock: "MockTx...61bE",
  },
];
