import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddExpenseModal } from "@/components/AddExpenseModal";
import { BudgetRing } from "@/components/BudgetRing";
import { ExpenseCard } from "@/components/ExpenseCard";
import { SavingsModal } from "@/components/SavingsModal";
import { SpendingAlert } from "@/components/SpendingAlert";
import { Category, Expense, useExpenses } from "@/context/ExpenseContext";
import { useColors } from "@/hooks/useColors";

const QUICK_ADDS: { label: string; emoji: string; amount: number; category: Category; description: string }[] = [
  { label: "Chai", emoji: "☕", amount: 20, category: "food", description: "Chai" },
  { label: "Mess", emoji: "🍛", amount: 80, category: "food", description: "Mess meal" },
  { label: "Auto", emoji: "🛺", amount: 50, category: "transport", description: "Auto ride" },
  { label: "Snack", emoji: "🍪", amount: 40, category: "food", description: "Snack" },
  { label: "Recharge", emoji: "📱", amount: 200, category: "other", description: "Mobile recharge" },
  { label: "Books", emoji: "📚", amount: 150, category: "education", description: "Books / stationery" },
];

const CATEGORY_COLORS: Record<Category, string> = {
  food: "#f59e0b",
  rent: "#6366f1",
  transport: "#0ea5e9",
  education: "#10b981",
  entertainment: "#ec4899",
  health: "#ef4444",
  clothing: "#8b5cf6",
  other: "#6b7280",
};

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  const {
    expenses,
    profile,
    alertState,
    dismissAlert,
    addExpense,
    weeklyTotal,
    monthlyTotal,
    weeklyRemaining,
    monthlyRemaining,
    categoryTotals,
  } = useExpenses();

  const [showAdd, setShowAdd] = useState(false);
  const [showSavings, setShowSavings] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>(undefined);

  const handleQuickAdd = (q: typeof QUICK_ADDS[number]) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    addExpense({
      amount: q.amount,
      category: q.category,
      description: q.description,
      date: new Date().toISOString(),
    });
  };

  const currencySymbol = "₹";

  const recentExpenses = expenses.slice(0, 5);

  const weeklyOverAmount = Math.max(0, weeklyTotal - profile.weeklyLimit);
  const monthlyOverAmount = Math.max(0, monthlyTotal - profile.monthlyLimit);
  const overAmount = alertState.type === "monthly" ? monthlyOverAmount : weeklyOverAmount;

  const topCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={isDark ? ["#1e1b4b", colors.background] : ["#eef2ff", colors.background]}
        style={[styles.headerGradient, { paddingTop: topPad }]}
      >
        <Animated.View entering={FadeInDown.duration(400)} style={styles.headerContent}>
          <View>
            <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
              Hello, {profile.name}
            </Text>
            <Text style={[styles.pageTitle, { color: colors.foreground }]}>Overview</Text>
          </View>
          {profile.isPro && (
            <Pressable
              onPress={() => {
                if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowSavings(true);
              }}
              style={[styles.savingsBtn, { backgroundColor: colors.success + "20", borderRadius: colors.radius }]}
            >
              <Feather name="archive" size={16} color={colors.success} />
              <Text style={[styles.savingsBtnText, { color: colors.success }]}>Vault</Text>
            </Pressable>
          )}
        </Animated.View>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: isWeb ? 34 + 84 : insets.bottom + 100 },
        ]}
      >
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <View style={[styles.ringsCard, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border }]}>
            <View style={styles.ringRow}>
              <View style={styles.ringItem}>
                <BudgetRing
                  spent={weeklyTotal}
                  limit={profile.weeklyLimit}
                  label="weekly left"
                  currencySymbol={currencySymbol}
                />
                <Text style={[styles.ringLabel, { color: colors.mutedForeground }]}>This Week</Text>
                <Text style={[styles.ringSub, { color: colors.foreground }]}>
                  {currencySymbol}{weeklyTotal.toFixed(2)} / {currencySymbol}{profile.weeklyLimit}
                </Text>
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.ringItem}>
                <BudgetRing
                  spent={monthlyTotal}
                  limit={profile.monthlyLimit}
                  label="monthly left"
                  currencySymbol={currencySymbol}
                />
                <Text style={[styles.ringLabel, { color: colors.mutedForeground }]}>This Month</Text>
                <Text style={[styles.ringSub, { color: colors.foreground }]}>
                  {currencySymbol}{monthlyTotal.toFixed(2)} / {currencySymbol}{profile.monthlyLimit}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).duration(400)}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Quick Add</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickRow}
          >
            {QUICK_ADDS.map((q) => (
              <Pressable
                key={q.label}
                onPress={() => handleQuickAdd(q)}
                style={({ pressed }) => [
                  styles.quickChip,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderRadius: colors.radius,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Text style={styles.quickEmoji}>{q.emoji}</Text>
                <Text style={[styles.quickLabel, { color: colors.foreground }]}>{q.label}</Text>
                <Text style={[styles.quickAmount, { color: colors.mutedForeground }]}>
                  {currencySymbol}{q.amount}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>

        {topCategories.length > 0 && (
          <Animated.View entering={FadeInDown.delay(200).duration(400)}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Top Spending</Text>
            <View style={[styles.categoriesCard, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border }]}>
              {topCategories.map(([cat, total], i) => {
                const pct = monthlyTotal > 0 ? total / monthlyTotal : 0;
                const catColor = CATEGORY_COLORS[cat as Category] || "#6b7280";
                return (
                  <View key={cat} style={[styles.catRow, i < topCategories.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                    <View style={[styles.catDot, { backgroundColor: catColor }]} />
                    <Text style={[styles.catName, { color: colors.foreground }]}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </Text>
                    <View style={styles.catRight}>
                      <View style={[styles.catBar, { backgroundColor: colors.muted }]}>
                        <View style={[styles.catFill, { backgroundColor: catColor, width: `${pct * 100}%` as any }]} />
                      </View>
                      <Text style={[styles.catAmount, { color: colors.foreground }]}>
                        {currencySymbol}{total.toFixed(2)}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        )}

        {recentExpenses.length > 0 && (
          <Animated.View entering={FadeInDown.delay(300).duration(400)}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Expenses</Text>
            {recentExpenses.map((expense, i) => (
              <ExpenseCard
                key={expense.id}
                expense={expense}
                currencySymbol={currencySymbol}
                index={i}
                onEdit={() => setEditingExpense(expense)}
              />
            ))}
          </Animated.View>
        )}

        {expenses.length === 0 && (
          <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.emptyState}>
            <Feather name="credit-card" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No expenses yet</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Tap the + button to log your first expense
            </Text>
          </Animated.View>
        )}
      </ScrollView>

      <Pressable
        style={[styles.fab, { backgroundColor: colors.primary, bottom: isWeb ? 84 + 24 : insets.bottom + 90 }]}
        onPress={() => {
          if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setShowAdd(true);
        }}
      >
        <Feather name="plus" size={28} color={colors.primaryForeground} />
      </Pressable>

      <AddExpenseModal visible={showAdd} onClose={() => setShowAdd(false)} />
      <AddExpenseModal
        visible={!!editingExpense}
        expense={editingExpense}
        onClose={() => setEditingExpense(undefined)}
      />
      <SavingsModal visible={showSavings} onClose={() => setShowSavings(false)} />
      <SpendingAlert
        visible={alertState.shown}
        type={alertState.type}
        overAmount={overAmount}
        currency={profile.currency}
        isPro={profile.isPro}
        customAdvice={profile.customAdvice}
        onDismiss={dismissAlert}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerGradient: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: 12,
  },
  greeting: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginBottom: 2,
  },
  pageTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
  savingsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  savingsBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  ringsCard: {
    borderWidth: 1,
    padding: 20,
    marginBottom: 20,
  },
  ringRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  ringItem: {
    alignItems: "center",
    gap: 8,
  },
  divider: {
    width: 1,
    height: 100,
  },
  ringLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  ringSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginBottom: 12,
    marginTop: 4,
  },
  categoriesCard: {
    borderWidth: 1,
    padding: 4,
    marginBottom: 20,
  },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 10,
  },
  catDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  catName: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    width: 90,
  },
  catRight: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  catBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  catFill: {
    height: "100%",
    borderRadius: 3,
  },
  catAmount: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    width: 60,
    textAlign: "right",
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 60,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 12,
  },
  quickRow: {
    gap: 10,
    paddingBottom: 4,
    paddingRight: 16,
    marginBottom: 20,
  },
  quickChip: {
    width: 92,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: "center",
    borderWidth: 1,
    gap: 4,
  },
  quickEmoji: {
    fontSize: 26,
  },
  quickLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  quickAmount: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
});
