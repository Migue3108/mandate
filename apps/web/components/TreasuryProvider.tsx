"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { INITIAL_COMPANY_STATE, INITIAL_PAYMENTS } from "@/lib/mock";
import type {
  CompanyControlState,
  KillSwitchScope,
  PaymentRecord,
  RejectReason,
} from "@/lib/types";

interface TreasuryContextValue {
  companyState: CompanyControlState;
  payments: PaymentRecord[];
  pendingCount: number;
  toggleKillSwitch: (scope: KillSwitchScope, targetId?: string) => void;
  approvePayment: (paymentId: string) => void;
  rejectPayment: (paymentId: string, reason?: RejectReason) => void;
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

export function TreasuryProvider({ children }: { children: ReactNode }) {
  const [companyState, setCompanyState] =
    useState<CompanyControlState>(cloneInitialCompany);
  const [payments, setPayments] =
    useState<PaymentRecord[]>(cloneInitialPayments);

  const toggleKillSwitch = useCallback(
    (scope: KillSwitchScope, targetId?: string) => {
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
    },
    [],
  );

  const approvePayment = useCallback(
    (paymentId: string) => {
      const target = payments.find(
        (item) => item.id === paymentId && item.status === "PendingApproval",
      );
      if (!target) {
        return;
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
    },
    [payments],
  );

  const rejectPayment = useCallback(
    (paymentId: string, reason?: RejectReason) => {
      setPayments((prev) =>
        prev.map((item) =>
          item.id === paymentId && item.status === "PendingApproval"
            ? {
                ...item,
                status: "Rejected",
                reason: reason ?? item.reason ?? "OverPerTxLimit",
              }
            : item,
        ),
      );
    },
    [],
  );

  const resetMockData = useCallback(() => {
    setCompanyState(cloneInitialCompany());
    setPayments(cloneInitialPayments());
  }, []);

  const pendingCount = useMemo(
    () => payments.filter((item) => item.status === "PendingApproval").length,
    [payments],
  );

  const value = useMemo<TreasuryContextValue>(
    () => ({
      companyState,
      payments,
      pendingCount,
      toggleKillSwitch,
      approvePayment,
      rejectPayment,
      resetMockData,
    }),
    [
      companyState,
      payments,
      pendingCount,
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

export function useTreasury(): TreasuryContextValue {
  const ctx = useContext(TreasuryContext);
  if (!ctx) {
    throw new Error("useTreasury debe usarse dentro de TreasuryProvider");
  }
  return ctx;
}
