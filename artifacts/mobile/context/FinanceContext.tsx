import React, { createContext, useContext, useCallback, ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const BASE_URL = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`
  : `${typeof window !== "undefined" ? window.location.origin : ""}/api`;

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export type TransactionType = "income" | "expense" | "saving";

export interface Transaction {
  id: number;
  amount: number;
  category: string;
  user: string;
  type: TransactionType;
  paymentMode?: string;
  note?: string;
  date: string;
  receiptUrl?: string;
  createdAt: string;
}

export interface Investment {
  id: number;
  name: string;
  type: "sip" | "gold" | "liquid_fund" | "fd" | "emergency";
  investedAmount: number;
  currentValue: number;
  user: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialSummary {
  totalIncome: number;
  totalExpenses: number;
  totalSavings: number;
  totalInvestments: number;
  netWorth: number;
  monthlyExpenses: number;
  monthlyIncome: number;
  khushiSavings: number;
  mukundSavings: number;
  wealthLevel: number;
  wealthLevelName: string;
}

interface FinanceContextType {
  summary: FinancialSummary | undefined;
  transactions: Transaction[];
  investments: Investment[];
  isLoading: boolean;
  addTransaction: (data: Omit<Transaction, "id" | "createdAt">) => Promise<Transaction>;
  updateTransaction: (id: number, data: Partial<Omit<Transaction, "id" | "createdAt">>) => Promise<void>;
  deleteTransaction: (id: number) => Promise<void>;
  addInvestment: (data: Omit<Investment, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  updateInvestment: (id: number, data: Partial<Investment>) => Promise<void>;
  deleteInvestment: (id: number) => Promise<void>;
  refetchAll: () => void;
}

const FinanceContext = createContext<FinanceContextType | null>(null);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data: summary, isLoading: summaryLoading } = useQuery<FinancialSummary>({
    queryKey: ["summary"],
    queryFn: () => apiFetch("/summary"),
    refetchInterval: 30000,
  });

  const { data: transactions = [], isLoading: txLoading } = useQuery<Transaction[]>({
    queryKey: ["transactions"],
    queryFn: () => apiFetch("/transactions"),
  });

  const { data: investments = [], isLoading: invLoading } = useQuery<Investment[]>({
    queryKey: ["investments"],
    queryFn: () => apiFetch("/investments"),
  });

  const addTxMutation = useMutation({
    mutationFn: (data: Omit<Transaction, "id" | "createdAt">) =>
      apiFetch("/transactions", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["summary"] });
    },
  });

  const updateTxMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Omit<Transaction, "id" | "createdAt">> }) =>
      apiFetch(`/transactions/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["summary"] });
    },
  });

  const deleteTxMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/transactions/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["summary"] });
    },
  });

  const addInvMutation = useMutation({
    mutationFn: (data: Omit<Investment, "id" | "createdAt" | "updatedAt">) =>
      apiFetch("/investments", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["investments"] });
      queryClient.invalidateQueries({ queryKey: ["summary"] });
    },
  });

  const updateInvMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Investment> }) =>
      apiFetch(`/investments/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["investments"] });
      queryClient.invalidateQueries({ queryKey: ["summary"] });
    },
  });

  const deleteInvMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch(`/investments/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["investments"] });
      queryClient.invalidateQueries({ queryKey: ["summary"] });
    },
  });

  const refetchAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["summary"] });
    queryClient.invalidateQueries({ queryKey: ["transactions"] });
    queryClient.invalidateQueries({ queryKey: ["investments"] });
  }, [queryClient]);

  return (
    <FinanceContext.Provider
      value={{
        summary,
        transactions,
        investments,
        isLoading: summaryLoading || txLoading || invLoading,
        addTransaction: (data) => addTxMutation.mutateAsync(data),
        updateTransaction: (id, data) => updateTxMutation.mutateAsync({ id, data }),
        deleteTransaction: (id) => deleteTxMutation.mutateAsync(id),
        addInvestment: (data) => addInvMutation.mutateAsync(data),
        updateInvestment: (id, data) => updateInvMutation.mutateAsync({ id, data }),
        deleteInvestment: (id) => deleteInvMutation.mutateAsync(id),
        refetchAll,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used within FinanceProvider");
  return ctx;
}
