import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { sendLocalNotification } from "@/lib/notify";

export type Category =
  | "food"
  | "rent"
  | "transport"
  | "education"
  | "entertainment"
  | "health"
  | "clothing"
  | "other";

export type PaymentMethod = "upi" | "card" | "cash" | "netbanking" | "other";

export interface Expense {
  id: string;
  amount: number;
  category: Category;
  description: string;
  date: string;
  createdAt: number;
  paymentMethod?: PaymentMethod;
  payee?: string;
}

export interface UserProfile {
  name: string;
  currency: string;
  weeklyLimit: number;
  monthlyLimit: number;
  parentCode: string;
  isPro: boolean;
  customAdvice: string;
  savings: number;
  savingsGoal: number;
  savingsGoalName: string;
  parentLinkedAt: number;
  parentNotificationsEnabled: boolean;
}

export interface SpendingAlert {
  type: "weekly" | "monthly";
  shown: boolean;
  weekKey: string;
  monthKey: string;
  parentNotifiedWeek: string;
  parentNotifiedMonth: string;
}

interface ExpenseContextValue {
  expenses: Expense[];
  profile: UserProfile;
  alertState: SpendingAlert;
  addExpense: (expense: Omit<Expense, "id" | "createdAt">) => void;
  editExpense: (id: string, updates: Omit<Expense, "id" | "createdAt">) => void;
  deleteExpense: (id: string) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  dismissAlert: () => void;
  weeklyTotal: number;
  monthlyTotal: number;
  weeklyRemaining: number;
  monthlyRemaining: number;
  categoryTotals: Record<Category, number>;
  recentPayees: string[];
  addToSavings: (amount: number) => void;
  generateParentCode: () => void;
  linkParent: () => void;
  unlinkParent: () => void;
  setParentNotifications: (enabled: boolean) => void;
}

const defaultProfile: UserProfile = {
  name: "Student",
  currency: "INR",
  weeklyLimit: 2000,
  monthlyLimit: 8000,
  parentCode: "",
  isPro: false,
  customAdvice: "",
  savings: 0,
  savingsGoal: 10000,
  savingsGoalName: "Emergency Fund",
  parentLinkedAt: 0,
  parentNotificationsEnabled: false,
};

const defaultAlert: SpendingAlert = {
  type: "weekly",
  shown: false,
  weekKey: "",
  monthKey: "",
  parentNotifiedWeek: "",
  parentNotifiedMonth: "",
};

const ExpenseContext = createContext<ExpenseContextValue | null>(null);

function getWeekKey(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split("T")[0];
}

function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function generateCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export function ExpenseProvider({ children }: { children: React.ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [alertState, setAlertState] = useState<SpendingAlert>(defaultAlert);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [expData, profData, alertData] = await Promise.all([
          AsyncStorage.getItem("expenses"),
          AsyncStorage.getItem("profile"),
          AsyncStorage.getItem("alertState"),
        ]);
        if (expData) setExpenses(JSON.parse(expData));
        if (profData) setProfile({ ...defaultProfile, ...JSON.parse(profData) });
        if (alertData) setAlertState({ ...defaultAlert, ...JSON.parse(alertData) });
      } catch (_) {}
      setLoaded(true);
    }
    load();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem("expenses", JSON.stringify(expenses));
  }, [expenses, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem("profile", JSON.stringify(profile));
  }, [profile, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem("alertState", JSON.stringify(alertState));
  }, [alertState, loaded]);

  const now = new Date();
  const currentWeekKey = getWeekKey(now);
  const currentMonthKey = getMonthKey(now);

  const weeklyTotal = expenses
    .filter((e) => getWeekKey(new Date(e.date)) === currentWeekKey)
    .reduce((sum, e) => sum + e.amount, 0);

  const monthlyTotal = expenses
    .filter((e) => getMonthKey(new Date(e.date)) === currentMonthKey)
    .reduce((sum, e) => sum + e.amount, 0);

  const weeklyRemaining = Math.max(0, profile.weeklyLimit - weeklyTotal);
  const monthlyRemaining = Math.max(0, profile.monthlyLimit - monthlyTotal);

  const categoryTotals = expenses.reduce(
    (acc, e) => {
      if (getMonthKey(new Date(e.date)) === currentMonthKey) {
        acc[e.category] = (acc[e.category] || 0) + e.amount;
      }
      return acc;
    },
    {} as Record<Category, number>
  );

  const addExpense = useCallback(
    (expense: Omit<Expense, "id" | "createdAt">) => {
      const newExpense: Expense = {
        ...expense,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        createdAt: Date.now(),
      };
      setExpenses((prev) => [newExpense, ...prev]);

      setAlertState((prev) => {
        const newWeeklyTotal =
          expenses
            .filter((e) => getWeekKey(new Date(e.date)) === currentWeekKey)
            .reduce((s, e) => s + e.amount, 0) + expense.amount;

        const newMonthlyTotal =
          expenses
            .filter((e) => getMonthKey(new Date(e.date)) === currentMonthKey)
            .reduce((s, e) => s + e.amount, 0) + expense.amount;

        const monthBreached = newMonthlyTotal > profile.monthlyLimit;
        const weekBreached = newWeeklyTotal > profile.weeklyLimit;

        const parentOn = profile.parentLinkedAt > 0 && profile.parentNotificationsEnabled;
        let nextParentNotifiedWeek = prev.parentNotifiedWeek;
        let nextParentNotifiedMonth = prev.parentNotifiedMonth;

        if (parentOn && monthBreached && prev.parentNotifiedMonth !== currentMonthKey) {
          nextParentNotifiedMonth = currentMonthKey;
          sendLocalNotification(
            "Monthly limit crossed",
            `${profile.name || "Your child"} spent ₹${newMonthlyTotal.toFixed(0)} this month — over the ₹${profile.monthlyLimit} cap.`
          ).catch(() => {});
        } else if (parentOn && weekBreached && prev.parentNotifiedWeek !== currentWeekKey) {
          nextParentNotifiedWeek = currentWeekKey;
          sendLocalNotification(
            "Weekly limit crossed",
            `${profile.name || "Your child"} spent ₹${newWeeklyTotal.toFixed(0)} this week — over the ₹${profile.weeklyLimit} cap.`
          ).catch(() => {});
        }

        if (monthBreached && prev.monthKey !== currentMonthKey) {
          return {
            type: "monthly",
            shown: true,
            weekKey: prev.weekKey,
            monthKey: currentMonthKey,
            parentNotifiedWeek: nextParentNotifiedWeek,
            parentNotifiedMonth: nextParentNotifiedMonth,
          };
        }
        if (weekBreached && prev.weekKey !== currentWeekKey) {
          return {
            type: "weekly",
            shown: true,
            weekKey: currentWeekKey,
            monthKey: prev.monthKey,
            parentNotifiedWeek: nextParentNotifiedWeek,
            parentNotifiedMonth: nextParentNotifiedMonth,
          };
        }
        if (
          nextParentNotifiedWeek !== prev.parentNotifiedWeek ||
          nextParentNotifiedMonth !== prev.parentNotifiedMonth
        ) {
          return {
            ...prev,
            parentNotifiedWeek: nextParentNotifiedWeek,
            parentNotifiedMonth: nextParentNotifiedMonth,
          };
        }
        return prev;
      });
    },
    [
      expenses,
      profile.weeklyLimit,
      profile.monthlyLimit,
      profile.parentLinkedAt,
      profile.parentNotificationsEnabled,
      profile.name,
      currentWeekKey,
      currentMonthKey,
    ]
  );

  const editExpense = useCallback(
    (id: string, updates: Omit<Expense, "id" | "createdAt">) => {
      setExpenses((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...updates } : e))
      );
    },
    []
  );

  const deleteExpense = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...updates }));
  }, []);

  const dismissAlert = useCallback(() => {
    setAlertState((prev) => ({ ...prev, shown: false }));
  }, []);

  const addToSavings = useCallback((amount: number) => {
    setProfile((prev) => ({ ...prev, savings: prev.savings + amount }));
  }, []);

  const generateParentCode = useCallback(() => {
    const code = generateCode();
    setProfile((prev) => ({ ...prev, parentCode: code }));
  }, []);

  const linkParent = useCallback(() => {
    setProfile((prev) => ({ ...prev, parentLinkedAt: Date.now() }));
  }, []);

  const unlinkParent = useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      parentLinkedAt: 0,
      parentNotificationsEnabled: false,
    }));
  }, []);

  const setParentNotifications = useCallback((enabled: boolean) => {
    setProfile((prev) => ({ ...prev, parentNotificationsEnabled: enabled }));
  }, []);

  const recentPayees = React.useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const e of expenses) {
      const p = e.payee?.trim();
      if (!p) continue;
      const key = p.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(p);
      if (out.length >= 8) break;
    }
    return out;
  }, [expenses]);

  return (
    <ExpenseContext.Provider
      value={{
        expenses,
        profile,
        alertState,
        addExpense,
        editExpense,
        deleteExpense,
        updateProfile,
        dismissAlert,
        weeklyTotal,
        monthlyTotal,
        weeklyRemaining,
        monthlyRemaining,
        categoryTotals,
        recentPayees,
        addToSavings,
        generateParentCode,
        linkParent,
        unlinkParent,
        setParentNotifications,
      }}
    >
      {children}
    </ExpenseContext.Provider>
  );
}

export function useExpenses() {
  const ctx = useContext(ExpenseContext);
  if (!ctx) throw new Error("useExpenses must be used within ExpenseProvider");
  return ctx;
}
