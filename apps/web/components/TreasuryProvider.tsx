"use client";

import { usePollar } from "@pollar/react";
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
  getExplorerClusterQuery,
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
const DEFAULT_ONCHAIN_APPROVER = "2rueEvrt8G5efL3rgU9Q448vzuzGRH5j3FSdSToCgU15";

export type WalletRole = "disconnected" | "cfo" | "readonly";

interface PollarCfoBridge {
  isAuthenticated: boolean;
  connectedAddress: string | null;
  walletCustody: "external" | "internal" | "smart" | null;
  canSignSolana: boolean;
  signSolanaTransaction: ((base64: string) => Promise<string>) | null;
}

const DEFAULT_BRIDGE: PollarCfoBridge = {
  isAuthenticated: false,
  connectedAddress: null,
  walletCustody: null,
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

  const connectedAddress = useMemo(() => {
    if (!isAuthenticated) return null;
    return solanaWallet?.address ?? wallet?.address ?? null;
  }, [isAuthenticated, solanaWallet, wallet]);

  const walletCustody = useMemo(() => {
    if (!isAuthenticated || !solanaWallet) return null;
    const c = solanaWallet.custody;
    if (c === "external" || c === "internal" || c === "smart") return c;
    return null;
  }, [isAuthenticated, solanaWallet]);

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
      isAuthenticated,
      connectedAddress,
      walletCustody,
      canSignSolana,
      signSolanaTransaction: canSignSolana ? signSolanaTransaction : null,
    }),
    [
      isAuthenticated,
      connectedAddress,
      walletCustody,
      canSignSolana,
      signSolanaTransaction,
    ],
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

export function humanizeCfoTxError(raw: unknown): string {
  const msg =
    raw instanceof Error
      ? raw.message
      : typeof raw === "string"
        ? raw
        : "No se pudo completar la firma en Solana.";
  const lower = msg.toLowerCase();

  if (
    lower.includes("reject") ||
    lower.includes("denied") ||
    lower.includes("cancel") ||
    lower.includes("4001") ||
    lower.includes("user declined")
  ) {
    return "Firma cancelada en Phantom. No se realizó ningún cambio on-chain.";
  }

  if (
    lower.includes("already") ||
    lower.includes("ya fue resuelt") ||
    lower.includes("notpending") ||
    lower.includes("6009")
  ) {
    return "Esta solicitud ya fue resuelta on-chain.";
  }

  if (
    lower.includes("blockhash") ||
    lower.includes("expir")
  ) {
    return "La ventana de firma expiró. Vuelve a pulsar para generar una transacción fresca.";
  }

  if (
    lower.includes("fetch") ||
    lower.includes("network") ||
    lower.includes("failed to fetch") ||
    lower.includes("conexión") ||
    lower.includes("timeout")
  ) {
    return "Sin conexión con el servidor o Solana devnet. Verifica tu red e inténtalo de nuevo.";
  }

  if (lower.includes("no coincide con el approver") || lower.includes("solo la wallet del cfo")) {
    return "Tu wallet conectada está en modo Solo lectura. Conecta la wallet Phantom del CFO autorizador.";
  }

  return msg;
}

export interface CfoTxOutcome {
  ok: boolean;
  signature?: string;
  explorerUrl?: string;
  error?: string;
}

interface TreasuryContextValue {
  companyState: CompanyControlState;
  payments: PaymentRecord[];
  pendingCount: number;
  isOnchain: boolean;
  isDemoMode: boolean;
  setDemoMode: (enabled: boolean) => void;
  isLoadingTreasury: boolean;
  isSubmittingTx: boolean;
  onchainApprover: string;
  connectedAddress: string | null;
  walletRole: WalletRole;
  isCfo: boolean;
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

function TreasuryStateManager({
  children,
  rpcUrl,
}: {
  children: ReactNode;
  rpcUrl?: string;
}) {
  const { connectedAddress, canSignSolana, signSolanaTransaction } =
    useContext(PollarBridgeContext);

  const solanaNetwork = useMemo(() => resolveSolanaNetwork(rpcUrl), [rpcUrl]);

  // Live mode by default whenever NEXT_PUBLIC_POLLAR_API_KEY is present;
  // Demo mode only when explicitly toggled by the user (or if Pollar API key is absent).
  const [isDemoMode, setIsDemoModeState] = useState<boolean>(!POLLAR_ENABLED);

  const [companyState, setCompanyState] =
    useState<CompanyControlState>(cloneInitialCompany);
  const [payments, setPayments] =
    useState<PaymentRecord[]>(cloneInitialPayments);
  const [companyPda, setCompanyPda] = useState<string | null>(null);
  const [onchainApprover, setOnchainApprover] = useState<string>(
    DEFAULT_ONCHAIN_APPROVER,
  );
  const [hasLoadedOnchain, setHasLoadedOnchain] = useState<boolean>(false);
  const [isLoadingTreasury, setIsLoadingTreasury] = useState<boolean>(
    POLLAR_ENABLED,
  );
  const [isSubmittingTx, setIsSubmittingTx] = useState<boolean>(false);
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
      if (!res.ok) {
        return;
      }
      const data = (await res.json()) as {
        company?: string;
        approver?: string;
        companyState?: CompanyControlState;
        payments?: PaymentRecord[];
      };
      if (data.companyState && Array.isArray(data.payments)) {
        setCompanyState(data.companyState);
        setPayments(data.payments);
        setCompanyPda(data.company ?? null);
        if (data.approver) {
          setOnchainApprover(data.approver);
        }
        setHasLoadedOnchain(true);
        setLastUpdatedAt(new Date());
      }
    } catch {
      // Keep last known snapshot on transient network hiccup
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

  const setDemoMode = useCallback(
    (enabled: boolean) => {
      setIsDemoModeState(enabled);
      if (enabled) {
        setCompanyState(cloneInitialCompany());
        setPayments(cloneInitialPayments());
      } else {
        void fetchTreasury(false);
      }
    },
    [fetchTreasury],
  );

  useEffect(() => {
    if (isDemoMode) return;

    const initialTimer = window.setTimeout(() => {
      if (
        typeof document === "undefined" ||
        document.visibilityState !== "hidden"
      ) {
        void fetchTreasury(!hasLoadedOnchain ? false : true);
      }
    }, 0);

    const intervalId = window.setInterval(() => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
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
  }, [isDemoMode, hasLoadedOnchain, fetchTreasury]);

  const isOnchain = !isDemoMode;

  const isCfo = Boolean(
    connectedAddress &&
      onchainApprover &&
      connectedAddress === onchainApprover &&
      canSignSolana,
  );

  const walletRole: WalletRole = useMemo(() => {
    if (!connectedAddress) return "disconnected";
    if (connectedAddress === onchainApprover && canSignSolana) return "cfo";
    return "readonly";
  }, [connectedAddress, onchainApprover, canSignSolana]);

  // Actions on-chain are enabled ONLY when connected as the actual CFO (company.approver) in live mode.
  const canSignOnchain = Boolean(isOnchain && isCfo && signSolanaTransaction);

  const buildExplorerTxUrl = useCallback(
    (signature: string) =>
      `https://explorer.solana.com/tx/${signature}${getExplorerClusterQuery(solanaNetwork.rpcUrl)}`,
    [solanaNetwork.rpcUrl],
  );

  const executeCfoTx = useCallback(
    async (payload: Record<string, unknown>): Promise<CfoTxOutcome> => {
      if (!connectedAddress) {
        return {
          ok: false,
          error:
            "Conecta tu wallet Phantom vía Pollar para firmar transacciones del CFO.",
        };
      }
      if (!isCfo || !canSignSolana || !signSolanaTransaction) {
        return {
          ok: false,
          error: `Modo Solo lectura: solo la wallet CFO autorizada (${onchainApprover.slice(0, 4)}…${onchainApprover.slice(-4)}) puede firmar esta acción.`,
        };
      }
      setIsSubmittingTx(true);
      try {
        // 1. Build gasless transaction on server with feePayer = relayer
        const buildRes = await fetch("/api/cfo/build", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, approver: connectedAddress }),
        });
        const buildData = (await buildRes.json()) as {
          tx?: string;
          error?: string;
        };
        if (!buildRes.ok || !buildData.tx) {
          return {
            ok: false,
            error: humanizeCfoTxError(
              buildData.error ?? "No se pudo construir la transacción.",
            ),
          };
        }

        // 2. CFO partially signs with Phantom via Pollar (0 SOL needed in CFO wallet)
        const signedBase64 = await signSolanaTransaction(buildData.tx);

        // 3. Submit partially-signed tx to relayer endpoint (/api/cfo/submit) for validation, feePayer co-sign & confirmation
        const submitRes = await fetch("/api/cfo/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tx: signedBase64 }),
        });
        const submitData = (await submitRes.json()) as {
          signature?: string;
          error?: string;
        };
        if (!submitRes.ok || !submitData.signature) {
          return {
            ok: false,
            error: humanizeCfoTxError(
              submitData.error ?? "El relayer rechazó o no pudo confirmar la transacción.",
            ),
          };
        }

        await refreshTreasury();
        return {
          ok: true,
          signature: submitData.signature,
          explorerUrl: buildExplorerTxUrl(submitData.signature),
        };
      } catch (err) {
        return {
          ok: false,
          error: humanizeCfoTxError(err),
        };
      } finally {
        setIsSubmittingTx(false);
      }
    },
    [
      connectedAddress,
      isCfo,
      canSignSolana,
      signSolanaTransaction,
      onchainApprover,
      refreshTreasury,
      buildExplorerTxUrl,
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
      return { ok: true, signature: "SIMULATED_DEMO" };
    },
    [companyState, companyPda, isOnchain, executeCfoTx],
  );

  const approvePayment = useCallback(
    async (paymentId: string): Promise<CfoTxOutcome> => {
      const target = payments.find(
        (item) => item.id === paymentId && item.status === "PendingApproval",
      );
      if (!target) {
        return {
          ok: false,
          error: "Esta solicitud de pago ya fue resuelta on-chain.",
        };
      }

      if (isOnchain) {
        return executeCfoTx({
          action: "approve",
          paymentRequest: paymentId,
        });
      }

      setPayments((prev) =>
        prev.map((item) =>
          item.id === paymentId
            ? {
                ...item,
                status: "Executed",
                reason: undefined,
                txSignatureMock: `SimTx...${paymentId.slice(-3).toUpperCase()}`,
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
      return { ok: true, signature: "SIMULATED_DEMO" };
    },
    [payments, isOnchain, executeCfoTx],
  );

  const rejectPayment = useCallback(
    async (
      paymentId: string,
      reason?: RejectReason,
    ): Promise<CfoTxOutcome> => {
      const target = payments.find(
        (item) => item.id === paymentId && item.status === "PendingApproval",
      );
      if (!target) {
        return {
          ok: false,
          error: "Esta solicitud de pago ya fue resuelta on-chain.",
        };
      }

      if (isOnchain) {
        return executeCfoTx({
          action: "reject",
          paymentRequest: paymentId,
        });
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
      return { ok: true, signature: "SIMULATED_DEMO" };
    },
    [payments, isOnchain, executeCfoTx],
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
      isDemoMode,
      setDemoMode,
      isLoadingTreasury,
      isSubmittingTx,
      onchainApprover,
      connectedAddress,
      walletRole,
      isCfo,
      cfoAddress: isCfo ? connectedAddress : null,
      canSignOnchain,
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
      isDemoMode,
      setDemoMode,
      isLoadingTreasury,
      isSubmittingTx,
      onchainApprover,
      connectedAddress,
      walletRole,
      isCfo,
      canSignOnchain,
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
