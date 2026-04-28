import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddExpenseModal } from "@/components/AddExpenseModal";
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

const QUOTES: { text: string; emoji: string }[] = [
  { text: "Saving ₹50 a day = ₹18,000 a year", emoji: "✨" },
  { text: "Future you is watching this swipe", emoji: "👀" },
  { text: "Track now, flex later", emoji: "💸" },
  { text: "Small chai today, big dreams tomorrow", emoji: "☕" },
  { text: "Budget = Freedom, not boring", emoji: "🕊️" },
  { text: "Every rupee saved is a step closer", emoji: "🚀" },
  { text: "Spend on memories, not just things", emoji: "📸" },
  { text: "Your future self is rooting for you", emoji: "💪" },
  { text: "Wealth is built one ₹1 at a time", emoji: "🌱" },
  { text: "Mess meal > Swiggy at midnight", emoji: "🍛" },
  { text: "FOMO costs money. Joy doesn't.", emoji: "🎯" },
  { text: "Discipline today, freedom tomorrow", emoji: "🔓" },
  { text: "Not all who save are stingy", emoji: "🧠" },
  { text: "A budget is telling money where to go", emoji: "🗺️" },
  { text: "You worked hard for this — own it", emoji: "👑" },
];

function QuoteBanner({ isDark }: { isDark: boolean }) {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * QUOTES.length));

  useEffect(() => {
    const id = setInterval(() => {
      setIdx((i) => (i + 1) % QUOTES.length);
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  const quote = QUOTES[idx];
  const onColor = isDark ? "rgba(255,255,255,0.92)" : "rgba(30,27,75,0.85)";

  return (
    <Animated.View
      key={idx}
      entering={FadeIn.duration(600)}
      style={styles.quoteWrap}
    >
      <Text style={[styles.quoteEmoji]}>{quote.emoji}</Text>
      <Text style={[styles.quoteText, { color: onColor }]}>
        "{quote.text}"
      </Text>
    </Animated.View>
  );
}

function getVibe(ratio: number): { emoji: string; label: string; color: string; glow: string } {
  if (ratio >= 1) return { emoji: "💀", label: "Over the line", color: "#fca5a5", glow: "#ef4444" };
  if (ratio >= 0.85) return { emoji: "🔥", label: "Slow down", color: "#fdba74", glow: "#f97316" };
  if (ratio >= 0.6) return { emoji: "⚡", label: "Watch it", color: "#fde68a", glow: "#f59e0b" };
  if (ratio >= 0.3) return { emoji: "✨", label: "Vibing", color: "#c4b5fd", glow: "#8b5cf6" };
  return { emoji: "🌱", label: "Just chillin'", color: "#86efac", glow: "#10b981" };
}

interface VibeCardProps {
  title: string;
  icon: keyof typeof Feather.glyphMap;
  spent: number;
  limit: number;
  currencySymbol: string;
  isDark: boolean;
  gradient: [string, string, string];
}

function VibeCard({ title, icon, spent, limit, currencySymbol, isDark, gradient }: VibeCardProps) {
  const ratio = limit > 0 ? Math.min(spent / limit, 1.5) : 0;
  const vibe = getVibe(ratio);
  const remaining = Math.max(0, limit - spent);
  const overBudget = spent > limit;
  const pct = Math.round(Math.min(ratio, 1) * 100);

  const onColor = isDark ? "#ffffff" : "#1e1b4b";
  const subColor = isDark ? "rgba(255,255,255,0.7)" : "rgba(30,27,75,0.65)";
  const trackColor = isDark ? "rgba(255,255,255,0.15)" : "rgba(30,27,75,0.12)";

  return (
    <View
      style={[
        vibeStyles.card,
        {
          shadowColor: vibe.glow,
        },
      ]}
    >
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={vibeStyles.gradient}
      >
        <View style={vibeStyles.headerRow}>
          <Feather name={icon} size={12} color={onColor} />
          <Text style={[vibeStyles.titleText, { color: onColor }]}>{title}</Text>
        </View>

        <Text style={[vibeStyles.emoji]}>{vibe.emoji}</Text>

        <Text style={[vibeStyles.bigAmount, { color: onColor }]} numberOfLines={1}>
          {overBudget ? "+" : ""}{currencySymbol}{(overBudget ? spent - limit : remaining).toFixed(0)}
        </Text>
        <Text style={[vibeStyles.subAmount, { color: subColor }]} numberOfLines={1}>
          {overBudget ? "over your limit" : "left to spend"}
        </Text>

        <View style={[vibeStyles.track, { backgroundColor: trackColor }]}>
          <View
            style={[
              vibeStyles.fill,
              {
                width: `${pct}%`,
                backgroundColor: overBudget ? "#fca5a5" : isDark ? "#ffffff" : "#312e81",
              },
            ]}
          />
        </View>

        <View style={vibeStyles.footerRow}>
          <View style={[vibeStyles.vibePill, { backgroundColor: vibe.glow + "33" }]}>
            <Text style={[vibeStyles.vibeText, { color: onColor }]}>{vibe.label}</Text>
          </View>
          <Text style={[vibeStyles.pctText, { color: subColor }]}>{pct}%</Text>
        </View>
      </LinearGradient>
    </View>
  );
}

const vibeStyles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 18,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  gradient: {
    padding: 14,
    minHeight: 200,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  titleText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.5,
  },
  emoji: {
    fontSize: 38,
    marginVertical: 4,
  },
  bigAmount: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subAmount: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    marginTop: 2,
    marginBottom: 12,
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 10,
  },
  fill: {
    height: "100%",
    borderRadius: 3,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  vibePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  vibeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  pctText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
});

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

        <QuoteBanner isDark={isDark} />
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: isWeb ? 34 + 84 : insets.bottom + 100 },
        ]}
      >
        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.vibeRow}>
          <VibeCard
            title="THIS WEEK"
            icon="zap"
            spent={weeklyTotal}
            limit={profile.weeklyLimit}
            currencySymbol={currencySymbol}
            isDark={isDark}
            gradient={isDark ? ["#312e81", "#4338ca", "#1e1b4b"] : ["#c7d2fe", "#818cf8", "#a78bfa"]}
          />
          <VibeCard
            title="THIS MONTH"
            icon="moon"
            spent={monthlyTotal}
            limit={profile.monthlyLimit}
            currencySymbol={currencySymbol}
            isDark={isDark}
            gradient={isDark ? ["#831843", "#9d174d", "#3b0764"] : ["#fbcfe8", "#f0abfc", "#c4b5fd"]}
          />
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
  quoteWrap: {
    marginTop: 18,
    marginHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  quoteEmoji: {
    fontSize: 22,
    marginBottom: 6,
  },
  quoteText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    fontStyle: "italic",
    textAlign: "center",
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  vibeRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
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
