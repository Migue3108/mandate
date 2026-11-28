export type PaymentStatus = "Executed" | "Rejected" | "PendingApproval";

export type RejectReason =
  | "VendorNotAllowed"
  | "OverPerTxLimit"
  | "OverDailyLimit"
  | "OutsideHours"
  | "Paused"
  | "InsufficientBudget"
  | "InsufficientFunds"
  | "RejectedByApprover"
  | "DuplicateInvoice"
  | "None";

export type KillSwitchScope = "company" | "department" | "agent";

export interface DepartmentBudget {
  id: string;
  name: string;
  spentUsdc: number;
  limitUsdc: number;
  dailySpentUsdc: number;
  dailyLimitUsdc: number;
  paused: boolean;
  activeAgentsCount: number;
}

export interface AgentSummary {
  id: string;
  name: string;
  departmentId: string;
  departmentName: string;
  role: string;
  perTxLimitUsdc: number;
  approvalThresholdUsdc?: number;
  dailyLimitUsdc: number;
  paused: boolean;
  walletMock: string;
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  agentId: string;
  agentName: string;
  departmentId: string;
  departmentName: string;
  vendorName: string;
  vendorWalletMock: string;
  vendorAddress?: string;
  amountUsdc: number;
  status: PaymentStatus;
  reason?: RejectReason;
  description: string;
  createdAt: string;
  txSignatureMock?: string;
}

export interface CompanyControlState {
  name: string;
  treasuryBalanceUsdc: number;
  paused: boolean;
  departments: DepartmentBudget[];
  agents: AgentSummary[];
}
