"use client";

import { usePollar } from "@pollar/react";
import { Connection } from "@solana/web3.js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { POLLAR_ENABLED } from "@/components/PollarShell";
import { INITIAL_COMPANY_STATE, INITIAL_PAYMENTS } from "@/lib/mock";
import {
  resolveSolanaNetwork,
  type SolanaNetworkInfo,
} from "@/lib/solana";
import type {
  CompanyControlState,
  KillSwitchScope,
  PaymentRecord,
  RejectReason,
} from "@/lib/types";

const AUTO_REFRESH_INTERVAL_MS = 5000;

interface PollarCfoBridge {
  solanaAddress: string | null;
  canSignSolana: boolean;
  signSolanaTransaction: ((base64: string) => Promise<string>) | null;
}

const DEFAULT_BRIDGE: PollarCfoBridge = {
  solanaAddress: null,
  canSignSolana: false,
  signSolanaTransaction: null,
};

const PollarBridgeContext = createContext<PollarCfoBridge>(DEFAULT_BRIDGE);

function PollarBridgeActive({ children }: { children: ReactNode }) {
  const { isAuthenticated, wallet, wallets, getClient } = usePollar();

  const solanaWallet = useMemo(() => {
    const fromList = wallets?.find((w) => w.chain === "SOLANA");
    if (fromList) return fromList;
    if (wallet && (wallet as { chain?: string }).chain === "SOLANA") return wallet;
    return null;
  }, [wallets, wallet]);

  const canSignSolana = Boolean(
    isAuthenticated &&
      solanaWallet &&
      solanaWallet.custody === "external" &&
      solanaWallet.address,
  );

  const signSolanaTransaction = useCallback(
    async (base64: string) => {
      const client = getClient();
      return client.signSolanaTransaction(base64);
    },
    [getClient],
  );

  const value = useMemo<PollarCfoBridge>(
    () => ({
      solanaAddress: canSignSolana ? solanaWallet?.address ?? null : null,
      canSignSolana,
      signSolanaTransaction: canSignSolana ? signSolanaTransaction : null,
    }),
    [canSignSolana, solanaWallet, signSolanaTransaction],
  );

  return (
    <PollarBridgeContext.Provider value={value}>
      {children}
    </PollarBridgeContext.Provider>
  );
}

function PollarBridge({ children }: { children: ReactNode }) {
  if (!POLLAR_ENABLED) {
    return (
      <PollarBridgeContext.Provider value={DEFAULT_BRIDGE}>
        {children}
      </PollarBridgeContext.Provider>
    );
  }
  return <PollarBridgeActive>{children}</PollarBridgeActive>;
}

export interface CfoTxOutcome {
  ok: boolean;
  signature?: string;
  error?: string;
}

interface TreasuryContextValue {
  companyState: CompanyControlState;
  payments: PaymentRecord[];
  pendingCount: number;
  isOnchain: boolean;
  isLoadingTreasury: boolean;
  isSubmittingTx: boolean;
  cfoAddress: string | null;
  canSignOnchain: boolean;
  solanaNetwork: SolanaNetworkInfo;
  lastUpdatedAt: Date | null;
  refreshTreasury: () => Promise<void>;
  toggleKillSwitch: (
    scope: KillSwitchScope,
    targetId?: string,
  ) => Promise<CfoTxOutcome>;
  approvePayment: (paymentId: string) => Promise<CfoTxOutcome>;
  rejectPayment: (
    paymentId: string,
    reason?: RejectReason,
  ) => Promise<CfoTxOutcome>;
  resetMockData: () => void;
}

const TreasuryContext = createContext<TreasuryContextValue | null>(null);

function cloneInitialCompany(): CompanyControlState {
  return {
    ...INITIAL_COMPANY_STATE,
    departments: INITIAL_COMPANY_STATE.departments.map((dept) => ({ ...dept })),
    agents: INITIAL_COMPANY_STATE.agents.map((agent) => ({ ...agent })),
  };
}

function cloneInitialPayments(): PaymentRecord[] {
  return INITIAL_PAYMENTS.map((payment) => ({ ...payment }));
}

function base64ToUint8Array(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function getClientConnection(rpcUrl?: string): Connection {
  const url =
    rpcUrl ??
    process.env.NEXT_PUBLIC_SOLANA_RPC ??
    "https://api.devnet.solana.com";
  return new Connection(url, "confirmed");
}

function TreasuryStateManager({
  children,
  rpcUrl,
}: {
  children: ReactNode;
  rpcUrl?: string;
}) {
  const { solanaAddress, canSignSolana, signSolanaTransaction } =
    useContext(PollarBridgeContext);

  const solanaNetwork = useMemo(() => resolveSolanaNetwork(rpcUrl), [rpcUrl]);

  const [companyState, setCompanyState] =
    useState<CompanyControlState>(cloneInitialCompany);
  const [payments, setPayments] =
    useState<PaymentRecord[]>(cloneInitialPayments);
  const [companyPda, setCompanyPda] = useState<string | null>(null);
  const [isOnchain, setIsOnchain] = useState(false);
  const [isLoadingTreasury, setIsLoadingTreasury] = useState(false);
  const [isSubmittingTx, setIsSubmittingTx] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  const isFetchingRef = useRef(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    isSubmittingRef.current = isSubmittingTx;
  }, [isSubmittingTx]);

  const fetchTreasury = useCallback(async (silent = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (!silent) {
      setIsLoadingTreasury(true);
    }
    try {
      const res = await fetch("/api/treasury", { cache: "no-store" });
      if (res.status === 503) {
        setIsOnchain(false);
        return;
      }
      if (!res.ok) {
        setIsOnchain(false);
        return;
      }
      const data = (await res.json()) as {
        company?: string;
        companyState?: CompanyControlState;
        payments?: PaymentRecord[];
      };
      if (data.companyState && Array.isArray(data.payments)) {
        setCompanyState(data.companyState);
        setPayments(data.payments);
        setCompanyPda(data.company ?? null);
        setIsOnchain(true);
        setLastUpdatedAt(new Date());
      }
    } catch {
      setIsOnchain(false);
    } finally {
      isFetchingRef.current = false;
      if (!silent) {
        setIsLoadingTreasury(false);
      }
    }
  }, []);

  const refreshTreasury = useCallback(async () => {
    await fetchTreasury(false);
  }, [fetchTreasury]);

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      if (typeof document === "undefined" || document.visibilityState !== "hidden") {
        void fetchTreasury(true);
      }
    }, 0);

    const intervalId = window.setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      if (!isSubmittingRef.current) {
        void fetchTreasury(true);
      }
    }, AUTO_REFRESH_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && !isSubmittingRef.current) {
        void fetchTreasury(true);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchTreasury]);

  const executeCfoTx = useCallback(
    async (payload: Record<string, unknown>): Promise<CfoTxOutcome> => {
      if (!canSignSolana || !solanaAddress || !signSolanaTransaction) {
        return {
          ok: false,
          error:
            "Conecta tu wallet Phantom vía Pollar para firmar transacciones del CFO.",
        };
      }
      setIsSubmittingTx(true);
      try {
        const res = await fetch("/api/cfo/build", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, approver: solanaAddress }),
        });
        const data = (await res.json()) as { tx?: string; error?: string };
        if (!res.ok || !data.tx) {
          return {
            ok: false,
            error: data.error ?? "No se pudo construir la transacción.",
          };
        }

        const signedBase64 = await signSolanaTransaction(data.tx);
        const connection = getClientConnection(solanaNetwork.rpcUrl);
        const rawTx = base64ToUint8Array(signedBase64);
        const signature = await connection.sendRawTransaction(rawTx, {
          skipPreflight: false,
        });
        const latest = await connection.getLatestBlockhash("confirmed");
        await connection.confirmTransaction(
          { signature, ...latest },
          "confirmed",
        );

        await refreshTreasury();
        return { ok: true, signature };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Error al firmar o enviar la transacción.",
        };
      } finally {
        setIsSubmittingTx(false);
      }
    },
    [
      canSignSolana,
      solanaAddress,
      signSolanaTransaction,
      refreshTreasury,
      solanaNetwork.rpcUrl,
    ],
  );

  const toggleKillSwitch = useCallback(
    async (
      scope: KillSwitchScope,
      targetId?: string,
    ): Promise<CfoTxOutcome> => {
      let currentPaused = false;
      if (scope === "company") {
        currentPaused = companyState.paused;
      } else if (scope === "department" && targetId) {
        currentPaused =
          companyState.departments.find((d) => d.id === targetId)?.paused ??
          false;
      } else if (scope === "agent" && targetId) {
        currentPaused =
          companyState.agents.find((a) => a.id === targetId)?.paused ?? false;
      }
      const nextPaused = !currentPaused;

      if (isOnchain) {
        const account =
          scope === "company" ? companyPda ?? undefined : targetId;
        return executeCfoTx({
          action: "pause",
          target: { scope, account },
          paused: nextPaused,
        });
      }

      if (!canSignSolana) {
        return {
          ok: false,
          error:
            "Conecta Phantom vía Pollar para autorizar esta acción.",
        };
      }

      setCompanyState((prev) => {
        if (scope === "company") {
          return { ...prev, paused: !prev.paused };
        }
        if (scope === "department" && targetId) {
          return {
            ...prev,
            departments: prev.departments.map((dept) =>
              dept.id === targetId ? { ...dept, paused: !dept.paused } : dept,
            ),
          };
        }
        if (scope === "agent" && targetId) {
          return {
            ...prev,
            agents: prev.agents.map((agent) =>
              agent.id === targetId
                ? { ...agent, paused: !agent.paused }
                : agent,
            ),
          };
        }
        return prev;
      });
      return { ok: true };
    },
    [companyState, companyPda, isOnchain, canSignSolana, executeCfoTx],
  );

  const approvePayment = useCallback(
    async (paymentId: string): Promise<CfoTxOutcome> => {
      const target = payments.find(
        (item) => item.id === paymentId && item.status === "PendingApproval",
      );
      if (!target) {
        return { ok: false, error: "Pago no encontrado o ya resuelto." };
      }

      if (isOnchain) {
        return executeCfoTx({
          action: "approve",
          paymentRequest: paymentId,
        });
      }

      if (!canSignSolana) {
        return {
          ok: false,
          error: "Conecta Phantom vía Pollar para aprobar pagos.",
        };
      }

      setPayments((prev) =>
        prev.map((item) =>
          item.id === paymentId
            ? {
                ...item,
                status: "Executed",
                reason: undefined,
                txSignatureMock: `MockTx...${paymentId.slice(-3).toUpperCase()}`,
              }
            : item,
        ),
      );

      setCompanyState((prev) => ({
        ...prev,
        treasuryBalanceUsdc: Math.max(
          0,
          prev.treasuryBalanceUsdc - target.amountUsdc,
        ),
        departments: prev.departments.map((dept) =>
          dept.id === target.departmentId
            ? {
                ...dept,
                spentUsdc: dept.spentUsdc + target.amountUsdc,
                dailySpentUsdc: dept.dailySpentUsdc + target.amountUsdc,
              }
            : dept,
        ),
      }));
      return { ok: true };
    },
    [payments, isOnchain, canSignSolana, executeCfoTx],
  );

  const rejectPayment = useCallback(
    async (
      paymentId: string,
      reason?: RejectReason,
    ): Promise<CfoTxOutcome> => {
      if (isOnchain) {
        return executeCfoTx({
          action: "reject",
          paymentRequest: paymentId,
        });
      }

      if (!canSignSolana) {
        return {
          ok: false,
          error: "Conecta Phantom vía Pollar para rechazar pagos.",
        };
      }

      setPayments((prev) =>
        prev.map((item) =>
          item.id === paymentId && item.status === "PendingApproval"
            ? {
                ...item,
                status: "Rejected",
                reason: reason ?? item.reason ?? "RejectedByApprover",
              }
            : item,
        ),
      );
      return { ok: true };
    },
    [isOnchain, canSignSolana, executeCfoTx],
  );

  const resetMockData = useCallback(() => {
    if (isOnchain) {
      void refreshTreasury();
      return;
    }
    setCompanyState(cloneInitialCompany());
    setPayments(cloneInitialPayments());
  }, [isOnchain, refreshTreasury]);

  const pendingCount = useMemo(
    () => payments.filter((item) => item.status === "PendingApproval").length,
    [payments],
  );

  const value = useMemo<TreasuryContextValue>(
    () => ({
      companyState,
      payments,
      pendingCount,
      isOnchain,
      isLoadingTreasury,
      isSubmittingTx,
      cfoAddress: solanaAddress,
      canSignOnchain: canSignSolana,
      solanaNetwork,
      lastUpdatedAt,
      refreshTreasury,
      toggleKillSwitch,
      approvePayment,
      rejectPayment,
      resetMockData,
    }),
    [
      companyState,
      payments,
      pendingCount,
      isOnchain,
      isLoadingTreasury,
      isSubmittingTx,
      solanaAddress,
      canSignSolana,
      solanaNetwork,
      lastUpdatedAt,
      refreshTreasury,
      toggleKillSwitch,
      approvePayment,
      rejectPayment,
      resetMockData,
    ],
  );

  return (
    <TreasuryContext.Provider value={value}>
      {children}
    </TreasuryContext.Provider>
  );
}

export function TreasuryProvider({
  children,
  rpcUrl,
}: {
  children: ReactNode;
  rpcUrl?: string;
}) {
  return (
    <PollarBridge>
      <TreasuryStateManager rpcUrl={rpcUrl}>{children}</TreasuryStateManager>
    </PollarBridge>
  );
}

export function useTreasury(): TreasuryContextValue {
  const ctx = useContext(TreasuryContext);
  if (!ctx) {
    throw new Error("useTreasury debe usarse dentro de TreasuryProvider");
  }
  return ctx;
}
