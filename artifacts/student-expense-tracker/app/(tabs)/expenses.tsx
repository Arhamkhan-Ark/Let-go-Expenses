import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddExpenseModal } from "@/components/AddExpenseModal";
import { ExpenseCard } from "@/components/ExpenseCard";
import { Category, Expense, useExpenses } from "@/context/ExpenseContext";
import { useColors } from "@/hooks/useColors";

const ALL_CATEGORIES: { key: Category | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "food", label: "Food" },
  { key: "rent", label: "Rent" },
  { key: "transport", label: "Transport" },
  { key: "education", label: "Education" },
  { key: "entertainment", label: "Fun" },
  { key: "health", label: "Health" },
  { key: "clothing", label: "Clothing" },
  { key: "other", label: "Other" },
];

export default function ExpensesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { expenses, profile } = useExpenses();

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
        e.amount.toString().includes(search);
      return matchCat && matchSearch;
    });
  }, [expenses, filterCat, search]);

  const totalFiltered = filtered.reduce((s, e) => s + e.amount, 0);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Expenses</Text>
        <View style={[styles.searchRow, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Search..."
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <Feather name="x-circle" size={16} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>

        <FlatList
          horizontal
          data={ALL_CATEGORIES}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item }) => {
            const active = filterCat === item.key;
            return (
              <Pressable
                onPress={() => setFilterCat(item.key as Category | "all")}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : colors.muted,
                    borderRadius: colors.radius - 4,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterLabel,
                    { color: active ? colors.primaryForeground : colors.mutedForeground },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>

      {filtered.length > 0 && (
        <View style={[styles.totalBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <Text style={[styles.totalLabel, { color: colors.mutedForeground }]}>
            {filtered.length} expense{filtered.length !== 1 ? "s" : ""}
          </Text>
          <Text style={[styles.totalAmount, { color: colors.primary }]}>
            {currencySymbol}{totalFiltered.toFixed(2)}
          </Text>
        </View>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: isWeb ? 84 + 34 : insets.bottom + 100 },
        ]}
        scrollEnabled={!!filtered.length}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Feather name="inbox" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {expenses.length === 0 ? "No expenses yet" : "No results found"}
            </Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              {expenses.length === 0
                ? "Start tracking your spending"
                : "Try a different search or filter"}
            </Text>
          </View>
        )}
        renderItem={({ item, index }) => (
          <ExpenseCard
            expense={item}
            currencySymbol={currencySymbol}
            index={index}
            onEdit={() => setEditingExpense(item)}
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
  header: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    paddingTop: 12,
    marginBottom: 12,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    padding: 0,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 4,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  filterLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  totalBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  totalLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  totalAmount: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  listContent: {
    padding: 16,
  },
  empty: {
    alignItems: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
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
