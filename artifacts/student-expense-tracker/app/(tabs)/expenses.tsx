import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddExpenseModal } from "@/components/AddExpenseModal";
import { ExpenseCard } from "@/components/ExpenseCard";
import { Category, Expense, useExpenses } from "@/context/ExpenseContext";
import { useColors } from "@/hooks/useColors";

const ALL_CATEGORIES: { key: Category | "all"; label: string; icon: string; color: string }[] = [
  { key: "all", label: "All", icon: "grid", color: "#6366f1" },
  { key: "food", label: "Food", icon: "coffee", color: "#f59e0b" },
  { key: "rent", label: "Rent", icon: "home", color: "#6366f1" },
  { key: "transport", label: "Transport", icon: "navigation", color: "#0ea5e9" },
  { key: "education", label: "Books", icon: "book", color: "#10b981" },
  { key: "entertainment", label: "Fun", icon: "music", color: "#ec4899" },
  { key: "health", label: "Health", icon: "heart", color: "#ef4444" },
  { key: "clothing", label: "Clothing", icon: "shopping-bag", color: "#8b5cf6" },
  { key: "other", label: "Other", icon: "more-horizontal", color: "#6b7280" },
];

function bucketFor(date: Date): { key: string; label: string; order: number } {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfWeek.getDate() - 6);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  if (date >= startOfToday) return { key: "today", label: "Today", order: 0 };
  if (date >= startOfYesterday) return { key: "yesterday", label: "Yesterday", order: 1 };
  if (date >= startOfWeek) return { key: "week", label: "Earlier this week", order: 2 };
  if (date >= startOfMonth) return { key: "month", label: "Earlier this month", order: 3 };
  return { key: "older", label: "Older", order: 4 };
}

export default function ExpensesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const { expenses } = useExpenses();

  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState<Category | "all">("all");
  const [showAdd, setShowAdd] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>(undefined);

  const currencySymbol = "₹";

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      const matchCat = filterCat === "all" || e.category === filterCat;
      const matchSearch =
        !search ||
        e.description.toLowerCase().includes(search.toLowerCase()) ||
        e.amount.toString().includes(search) ||
        (e.payee?.toLowerCase().includes(search.toLowerCase()) ?? false);
      return matchCat && matchSearch;
    });
  }, [expenses, filterCat, search]);

  const totalFiltered = filtered.reduce((s, e) => s + e.amount, 0);
  const avg = filtered.length > 0 ? totalFiltered / filtered.length : 0;

  const sections = useMemo(() => {
    const map = new Map<string, { key: string; label: string; order: number; data: Expense[] }>();
    for (const e of filtered) {
      const b = bucketFor(new Date(e.date));
      if (!map.has(b.key)) map.set(b.key, { ...b, data: [] });
      map.get(b.key)!.data.push(e);
    }
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [filtered]);

  const heroGradient = isDark
    ? ["#1e1b4b", "#312e81", "#0f0f1a"] as const
    : ["#a5b4fc", "#818cf8", "#c7d2fe"] as const;

  const onHeroColor = isDark ? "#ffffff" : "#1e1b4b";
  const onHeroSub = isDark ? "rgba(255,255,255,0.7)" : "rgba(30,27,75,0.65)";

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: topPad + 8 }]}
      >
        <Animated.View entering={FadeInDown.duration(350)}>
          <Text style={[styles.heroEyebrow, { color: onHeroSub }]}>YOUR MONEY MOVES</Text>
          <Text style={[styles.heroTitle, { color: onHeroColor }]}>Expenses</Text>

          <View style={styles.statRow}>
            <View style={styles.statBlock}>
              <Text style={[styles.statValue, { color: onHeroColor }]} numberOfLines={1}>
                {currencySymbol}{totalFiltered.toFixed(0)}
              </Text>
              <Text style={[styles.statLabel, { color: onHeroSub }]}>Total tracked</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: onHeroSub }]} />
            <View style={styles.statBlock}>
              <Text style={[styles.statValue, { color: onHeroColor }]}>{filtered.length}</Text>
              <Text style={[styles.statLabel, { color: onHeroSub }]}>
                {filtered.length === 1 ? "entry" : "entries"}
              </Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: onHeroSub }]} />
            <View style={styles.statBlock}>
              <Text style={[styles.statValue, { color: onHeroColor }]} numberOfLines={1}>
                {currencySymbol}{avg.toFixed(0)}
              </Text>
              <Text style={[styles.statLabel, { color: onHeroSub }]}>Avg / entry</Text>
            </View>
          </View>

          <View
            style={[
              styles.searchRow,
              {
                backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.55)",
                borderRadius: 14,
              },
            ]}
          >
            <Feather name="search" size={16} color={onHeroColor} />
            <TextInput
              style={[styles.searchInput, { color: onHeroColor }]}
              placeholder="Search expenses, payees…"
              placeholderTextColor={onHeroSub}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")} hitSlop={8}>
                <Feather name="x-circle" size={16} color={onHeroColor} />
              </Pressable>
            )}
          </View>
        </Animated.View>
      </LinearGradient>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        style={[styles.filterStrip, { backgroundColor: colors.background, borderBottomColor: colors.border }]}
      >
        {ALL_CATEGORIES.map((item) => {
          const active = filterCat === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setFilterCat(item.key as Category | "all")}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? item.color : colors.muted,
                  borderRadius: 999,
                },
              ]}
            >
              <Feather
                name={item.icon as any}
                size={13}
                color={active ? "#ffffff" : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.filterLabel,
                  { color: active ? "#ffffff" : colors.mutedForeground },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionList
        sections={sections as any}
        keyExtractor={(item: Expense) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: isWeb ? 84 + 34 : insets.bottom + 100 },
        ]}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.primary + "15" }]}>
              <Feather
                name={expenses.length === 0 ? "credit-card" : "search"}
                size={36}
                color={colors.primary}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {expenses.length === 0 ? "Nothing here yet" : "No matches"}
            </Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              {expenses.length === 0
                ? "Tap the + button to log your first expense"
                : "Try a different keyword or category"}
            </Text>
          </View>
        )}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionHeaderText, { color: colors.foreground }]}>
              {(section as any).label}
            </Text>
            <View style={[styles.sectionCountPill, { backgroundColor: colors.muted }]}>
              <Text style={[styles.sectionCountText, { color: colors.mutedForeground }]}>
                {(section as any).data.length}
              </Text>
            </View>
          </View>
        )}
        renderItem={({ item, index }) => (
          <ExpenseCard
            expense={item as Expense}
            currencySymbol={currencySymbol}
            index={index}
            onEdit={() => setEditingExpense(item as Expense)}
          />
        )}
      />

      <Pressable
        style={[styles.fab, { backgroundColor: colors.primary, bottom: isWeb ? 84 + 24 : insets.bottom + 90 }]}
        onPress={() => setShowAdd(true)}
      >
        <Feather name="plus" size={28} color={colors.primaryForeground} />
      </Pressable>

      <AddExpenseModal visible={showAdd} onClose={() => setShowAdd(false)} />
      <AddExpenseModal
        visible={!!editingExpense}
        expense={editingExpense}
        onClose={() => setEditingExpense(undefined)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  heroEyebrow: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.6,
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
    marginBottom: 16,
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  statBlock: {
    flex: 1,
    paddingHorizontal: 4,
  },
  statValue: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    marginTop: 2,
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 28,
    opacity: 0.35,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    padding: 0,
  },
  filterStrip: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filterRow: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  listContent: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  sectionHeaderText: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.3,
  },
  sectionCountPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  sectionCountText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  empty: {
    alignItems: "center",
    paddingTop: 70,
    gap: 12,
  },
  emptyIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginTop: 4,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 40,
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
});
