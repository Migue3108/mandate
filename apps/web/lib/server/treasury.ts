import "server-only";
import { BN } from "@coral-xyz/anchor";
import {
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  getAccount,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { PublicKey, Transaction, type TransactionInstruction } from "@solana/web3.js";
import type {
  AgentSummary,
  CompanyControlState,
  DepartmentBudget,
  PaymentRecord,
  PaymentStatus,
  RejectReason,
} from "@/lib/types";
import {
  DEFAULT_USDC_MINT,
  RelayerError,
  getConnection,
  requireExpectedCompanyPda,
  requireProgram,
} from "./relayer";

const USDC_DECIMALS = 6;
const USDC_DIVISOR = 10 ** USDC_DECIMALS;
const TREASURY_CACHE_TTL_MS = 3000;

interface TreasuryCacheEntry {
  snapshot: TreasurySnapshot;
  expiresAt: number;
}

let treasurySnapshotCache: TreasuryCacheEntry | null = null;
let treasuryInflightPromise: Promise<TreasurySnapshot> | null = null;

export function invalidateTreasuryCache(): void {
  treasurySnapshotCache = null;
}

function toUsdc(raw: unknown): number {
  if (BN.isBN(raw)) return Number((raw as BN).toString()) / USDC_DIVISOR;
  if (typeof raw === "bigint") return Number(raw) / USDC_DIVISOR;
  if (typeof raw === "number") return raw / USDC_DIVISOR;
  if (typeof raw === "string") return Number(raw) / USDC_DIVISOR;
  if (raw && typeof raw === "object" && "toString" in raw) {
    return Number(String(raw)) / USDC_DIVISOR;
  }
  return 0;
}

function shortenKey(pk: PublicKey | string): string {
  const s = typeof pk === "string" ? pk : pk.toBase58();
  return `${s.slice(0, 4)}…${s.slice(-4)}`;
}

function pascalEnum<T extends string>(obj: unknown, fallback: T): T {
  if (obj && typeof obj === "object") {
    const key = Object.keys(obj)[0];
    if (key) return (key.charAt(0).toUpperCase() + key.slice(1)) as T;
  }
  return fallback;
}

function invoiceHex(hash: number[] | Uint8Array): string {
  const hex = Buffer.from(hash).toString("hex").slice(0, 8).toUpperCase();
  return `FAC-${hex}`;
}

export interface TreasurySnapshot {
  company: string;
  approver: string;
  companyState: CompanyControlState;
  payments: PaymentRecord[];
}

interface RawAccount<T> {
  publicKey: PublicKey;
  account: T;
}

interface CompanyAccount {
  admin: PublicKey;
  approver: PublicKey;
  usdcMint: PublicKey;
  vault: PublicKey;
  paused: boolean;
  bump: number;
}

interface DepartmentAccount {
  company: PublicKey;
  name: string;
  budgetPerPeriod: BN;
  periodSecs: BN;
  periodStart: BN;
  spentInPeriod: BN;
  paused: boolean;
  bump: number;
}

interface AgentPolicyAccount {
  company: PublicKey;
  department: PublicKey;
  agent: PublicKey;
  maxPerTx: BN;
  maxPerDay: BN;
  approvalThreshold: BN;
  hourStartUtc: number;
  hourEndUtc: number;
  dayStart: BN;
  spentToday: BN;
  paused: boolean;
  bump: number;
}

interface PaymentRequestAccount {
  company: PublicKey;
  department: PublicKey;
  agentPolicy: PublicKey;
  agent: PublicKey;
  vendor: PublicKey;
  invoiceHash: number[];
  amount: BN;
  status: unknown;
  reason: unknown;
  createdAt: BN;
  resolvedAt: BN;
  bump: number;
}

interface MemcmpFilter {
  memcmp: {
    offset: number;
    bytes: string;
  };
}

/**
 * F-06: Resolves the exact Company PDA derived from COMPANY_ADMIN_PUBKEY without
 * falling back to `companies[0]`, and filters child accounts on-chain via `memcmp`.
 * Uses a 3-second in-memory snapshot cache to avoid burst `getProgramAccounts` RPC calls.
 */
export async function fetchOnchainTreasury(): Promise<TreasurySnapshot> {
  const now = Date.now();
  if (treasurySnapshotCache && now < treasurySnapshotCache.expiresAt) {
    return treasurySnapshotCache.snapshot;
  }
  if (treasuryInflightPromise) {
    return treasuryInflightPromise;
  }

  treasuryInflightPromise = (async () => {
    try {
      const snapshot = await loadOnchainTreasuryUncached();
      treasurySnapshotCache = {
        snapshot,
        expiresAt: Date.now() + TREASURY_CACHE_TTL_MS,
      };
      return snapshot;
    } finally {
      treasuryInflightPromise = null;
    }
  })();

  return treasuryInflightPromise;
}

async function loadOnchainTreasuryUncached(): Promise<TreasurySnapshot> {
  const connection = getConnection();
  const program = requireProgram(connection);
  const companyPubkey = requireExpectedCompanyPda(program.programId);
  const accountsNs = program.account as Record<
    string,
    {
      fetchNullable: (pk: PublicKey) => Promise<unknown>;
      all: (filters?: MemcmpFilter[]) => Promise<RawAccount<unknown>[]>;
    }
  >;

  const companyFilter: MemcmpFilter[] = [
    {
      memcmp: {
        // 8-byte Anchor discriminator -> `pub company: Pubkey` is at offset 8
        offset: 8,
        bytes: companyPubkey.toBase58(),
      },
    },
  ];

  const [companyAccRaw, deptsForCompany, agentsForCompany, requestsForCompany] =
    await Promise.all([
      accountsNs.company.fetchNullable(companyPubkey) as Promise<CompanyAccount | null>,
      accountsNs.department.all(companyFilter) as Promise<RawAccount<DepartmentAccount>[]>,
      accountsNs.agentPolicy.all(companyFilter) as Promise<RawAccount<AgentPolicyAccount>[]>,
      accountsNs.paymentRequest.all(companyFilter) as Promise<RawAccount<PaymentRequestAccount>[]>,
    ]);

  if (!companyAccRaw) {
    throw new RelayerError(503, "Cuenta Company esperada no inicializada on-chain");
  }
  const companyAcc = companyAccRaw;

  let treasuryBalanceUsdc = 0;
  try {
    const vaultAcc = await getAccount(connection, companyAcc.vault);
    treasuryBalanceUsdc = Number(vaultAcc.amount) / USDC_DIVISOR;
  } catch {
    treasuryBalanceUsdc = 0;
  }

  const deptNameByKey = new Map<string, string>();
  for (const d of deptsForCompany) {
    deptNameByKey.set(d.publicKey.toBase58(), d.account.name);
  }

  const agents: AgentSummary[] = agentsForCompany.map((a) => {
    const pdaKey = a.publicKey.toBase58();
    const deptKey = a.account.department.toBase58();
    const deptName = deptNameByKey.get(deptKey) ?? shortenKey(a.account.department);
    const hours =
      a.account.hourStartUtc === a.account.hourEndUtc
        ? "24h UTC"
        : `${a.account.hourStartUtc}:00–${a.account.hourEndUtc}:00 UTC`;
    return {
      id: pdaKey,
      name: `Agente ${shortenKey(a.account.agent)}`,
      departmentId: deptKey,
      departmentName: deptName,
      role: `Umbral CFO: ${toUsdc(a.account.approvalThreshold)} USDC · Horario: ${hours}`,
      perTxLimitUsdc: toUsdc(a.account.maxPerTx),
      approvalThresholdUsdc: toUsdc(a.account.approvalThreshold),
      dailyLimitUsdc: toUsdc(a.account.maxPerDay),
      paused: Boolean(a.account.paused),
      walletMock: shortenKey(a.account.agent),
    };
  });

  const departments: DepartmentBudget[] = deptsForCompany.map((d) => {
    const deptKey = d.publicKey.toBase58();
    const deptAgents = agentsForCompany.filter((a) =>
      a.account.department.equals(d.publicKey),
    );
    const dailySpentUsdc = deptAgents.reduce(
      (sum, a) => sum + toUsdc(a.account.spentToday),
      0,
    );
    const dailyLimitUsdc = deptAgents.reduce(
      (sum, a) => sum + toUsdc(a.account.maxPerDay),
      0,
    );
    return {
      id: deptKey,
      name: d.account.name,
      spentUsdc: toUsdc(d.account.spentInPeriod),
      limitUsdc: toUsdc(d.account.budgetPerPeriod),
      dailySpentUsdc,
      dailyLimitUsdc,
      paused: Boolean(d.account.paused),
      activeAgentsCount: deptAgents.length,
    };
  });

  const agentByPolicyKey = new Map<string, AgentSummary>();
  for (const ag of agents) {
    agentByPolicyKey.set(ag.id, ag);
  }

  const payments: PaymentRecord[] = requestsForCompany
    .slice()
    .sort(
      (a, b) =>
        Number(b.account.createdAt.toString()) -
        Number(a.account.createdAt.toString()),
    )
    .map((r) => {
      const pdaKey = r.publicKey.toBase58();
      const deptKey = r.account.department.toBase58();
      const policyKey = r.account.agentPolicy.toBase58();
      const agentSummary = agentByPolicyKey.get(policyKey);
      const status = pascalEnum<PaymentStatus>(r.account.status, "PendingApproval");
      const reason = pascalEnum<RejectReason>(r.account.reason, "None");
      const createdAtSec = Number(r.account.createdAt.toString());
      const createdAtIso =
        createdAtSec > 0
          ? new Date(createdAtSec * 1000).toISOString()
          : new Date().toISOString();

      return {
        id: pdaKey,
        invoiceId: invoiceHex(r.account.invoiceHash),
        agentId: policyKey,
        agentName: agentSummary?.name ?? `Agente ${shortenKey(r.account.agent)}`,
        departmentId: deptKey,
        departmentName:
          deptNameByKey.get(deptKey) ?? shortenKey(r.account.department),
        vendorName: `Proveedor ${shortenKey(r.account.vendor)}`,
        vendorWalletMock: shortenKey(r.account.vendor),
        vendorAddress: r.account.vendor.toBase58(),
        amountUsdc: toUsdc(r.account.amount),
        status,
        reason: reason === "None" ? undefined : reason,
        description: `Solicitud on-chain (${shortenKey(r.publicKey)}) hacia ${r.account.vendor.toBase58()}`,
        createdAt: createdAtIso,
        txSignatureMock: shortenKey(r.publicKey),
      };
    });

  return {
    company: companyPubkey.toBase58(),
    approver: companyAcc.approver.toBase58(),
    companyState: {
      name: process.env.NEXT_PUBLIC_COMPANY_NAME ?? "Mandate Tech S.A.P.I.",
      treasuryBalanceUsdc,
      paused: Boolean(companyAcc.paused),
      departments,
      agents,
    },
    payments,
  };
}

export type CfoAction = "approve" | "reject" | "pause";

export interface BuildCfoTxInput {
  action: CfoAction;
  approver: PublicKey;
  paymentRequest?: PublicKey;
  target?: {
    scope: "company" | "department" | "agent";
    account?: PublicKey;
  };
  paused?: boolean;
}

/**
 * Builds an UNSIGNED transaction (feePayer = approver) for:
 * - approve_payment()
 * - reject_payment()
 * - set_paused(target, paused)
 */
export async function buildCfoTx(input: BuildCfoTxInput): Promise<string> {
  const connection = getConnection();
  const program = requireProgram(connection);
  const accountsNs = program.account as Record<
    string,
    {
      fetch: (pk: PublicKey) => Promise<unknown>;
      all: () => Promise<RawAccount<unknown>[]>;
    }
  >;

  const ixs: TransactionInstruction[] = [];

  if (input.action === "approve") {
    if (!input.paymentRequest) {
      throw new RelayerError(400, "paymentRequest requerido para approve");
    }
    const reqAcc = (await accountsNs.paymentRequest.fetch(
      input.paymentRequest,
    )) as PaymentRequestAccount;
    const compAcc = (await accountsNs.company.fetch(
      reqAcc.company,
    )) as CompanyAccount;
    const mint = compAcc.usdcMint ?? new PublicKey(process.env.USDC_MINT ?? DEFAULT_USDC_MINT);
    const vendorToken = getAssociatedTokenAddressSync(mint, reqAcc.vendor, true);

    // F-08.2: Ensure vendor ATA exists before approve_payment executes transfer_from_vault.
    ixs.push(
      createAssociatedTokenAccountIdempotentInstruction(
        input.approver,
        vendorToken,
        reqAcc.vendor,
        mint,
      ),
    );

    const approveIx = await program.methods
      .approvePayment()
      .accountsPartial({
        approver: input.approver,
        company: reqAcc.company,
        department: reqAcc.department,
        agentPolicy: reqAcc.agentPolicy,
        paymentRequest: input.paymentRequest,
        vendor: reqAcc.vendor,
        vault: compAcc.vault,
        vendorToken,
        tokenProgram: TOKEN_PROGRAM_ID,
      } as never)
      .instruction();
    ixs.push(approveIx);
  } else if (input.action === "reject") {
    if (!input.paymentRequest) {
      throw new RelayerError(400, "paymentRequest requerido para reject");
    }
    const reqAcc = (await accountsNs.paymentRequest.fetch(
      input.paymentRequest,
    )) as PaymentRequestAccount;

    const rejectIx = await program.methods
      .rejectPayment()
      .accountsPartial({
        approver: input.approver,
        company: reqAcc.company,
        paymentRequest: input.paymentRequest,
      } as never)
      .instruction();
    ixs.push(rejectIx);
  } else if (input.action === "pause") {
    if (typeof input.paused !== "boolean") {
      throw new RelayerError(400, "paused (boolean) requerido para pause");
    }
    if (!input.target) {
      throw new RelayerError(400, "target requerido para pause");
    }

    let companyKey: PublicKey;
    let departmentKey: PublicKey | null = null;
    let agentPolicyKey: PublicKey | null = null;
    let targetEnum: Record<string, Record<string, never>>;

    if (input.target.scope === "company") {
      companyKey = input.target.account ?? requireExpectedCompanyPda(program.programId);
      targetEnum = { company: {} };
    } else if (input.target.scope === "department") {
      if (!input.target.account) {
        throw new RelayerError(400, "target.account requerido para department");
      }
      departmentKey = input.target.account;
      const deptAcc = (await accountsNs.department.fetch(
        departmentKey,
      )) as DepartmentAccount;
      companyKey = deptAcc.company;
      targetEnum = { department: {} };
    } else if (input.target.scope === "agent") {
      if (!input.target.account) {
        throw new RelayerError(400, "target.account requerido para agent");
      }
      agentPolicyKey = input.target.account;
      const policyAcc = (await accountsNs.agentPolicy.fetch(
        agentPolicyKey,
      )) as AgentPolicyAccount;
      companyKey = policyAcc.company;
      targetEnum = { agent: {} };
    } else {
      throw new RelayerError(400, "target.scope inválido");
    }

    const pauseIx = await program.methods
      .setPaused(targetEnum, input.paused)
      .accountsPartial({
        authority: input.approver,
        company: companyKey,
        department: departmentKey,
        agentPolicy: agentPolicyKey,
      } as never)
      .instruction();
    ixs.push(pauseIx);
  } else {
    throw new RelayerError(400, "action inválida");
  }

  const { blockhash } = await connection.getLatestBlockhash("confirmed");
  const tx = new Transaction({
    feePayer: input.approver,
    recentBlockhash: blockhash,
  });
  tx.add(...ixs);

  return tx
    .serialize({ requireAllSignatures: false, verifySignatures: false })
    .toString("base64");
}
