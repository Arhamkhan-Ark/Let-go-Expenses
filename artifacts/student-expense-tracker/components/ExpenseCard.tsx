import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeInRight,
  FadeOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { Expense, useExpenses } from "@/context/ExpenseContext";
import { useColors } from "@/hooks/useColors";

const CATEGORY_ICONS: Record<string, string> = {
  food: "coffee",
  rent: "home",
  transport: "navigation",
  education: "book",
  entertainment: "music",
  health: "heart",
  clothing: "shopping-bag",
  other: "more-horizontal",
};

const CATEGORY_COLORS: Record<string, string> = {
  food: "#f59e0b",
  rent: "#6366f1",
  transport: "#0ea5e9",
  education: "#10b981",
  entertainment: "#ec4899",
  health: "#ef4444",
  clothing: "#8b5cf6",
  other: "#6b7280",
};

const PAYMENT_LABELS: Record<string, { label: string; icon: string }> = {
  upi: { label: "UPI", icon: "smartphone" },
  card: { label: "Card", icon: "credit-card" },
  cash: { label: "Cash", icon: "dollar-sign" },
  netbanking: { label: "Net Banking", icon: "globe" },
  other: { label: "Other", icon: "more-horizontal" },
};

interface ExpenseCardProps {
  expense: Expense;
  currencySymbol: string;
  index: number;
  onEdit: () => void;
}

export function ExpenseCard({ expense, currencySymbol, index, onEdit }: ExpenseCardProps) {
  const colors = useColors();
  const { deleteExpense } = useExpenses();
  const scale = useSharedValue(1);

  const catColor = CATEGORY_COLORS[expense.category] || "#6b7280";
  const catIcon = CATEGORY_ICONS[expense.category] || "circle";

  const date = new Date(expense.date);
  const dateStr = date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
  const timeStr = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

  const handleDelete = () => {
    if (Platform.OS === "web") {
      deleteExpense(expense.id);
      return;
    }
    Alert.alert("Delete Expense", "Remove this expense?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          deleteExpense(expense.id);
        },
      },
    ]);
  };

  const handleEdit = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onEdit();
  };

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      entering={FadeInRight.delay(index * 30).duration(300)}
      exiting={FadeOutLeft.duration(200)}
      style={animStyle}
    >
      <Pressable
        onPressIn={() => { scale.value = withSpring(0.98); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderRadius: colors.radius,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: catColor + "20", borderRadius: colors.radius - 4 }]}>
          <Feather name={catIcon as any} size={20} color={catColor} />
        </View>

        <View style={styles.info}>
          <Text style={[styles.description, { color: colors.foreground }]} numberOfLines={1}>
            {expense.description}
            {expense.payee ? (
              <Text style={[styles.payee, { color: colors.mutedForeground }]}>
                {"  · "}{expense.payee}
              </Text>
            ) : null}
          </Text>
          <View style={styles.metaRow}>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              {dateStr} · {timeStr}
            </Text>
            {expense.paymentMethod && PAYMENT_LABELS[expense.paymentMethod] && (
              <View
                style={[
                  styles.payChip,
                  { backgroundColor: colors.success + "20", borderRadius: colors.radius - 6 },
                ]}
              >
                <Feather
                  name={PAYMENT_LABELS[expense.paymentMethod].icon as any}
                  size={9}
                  color={colors.success}
                />
                <Text style={[styles.payChipText, { color: colors.success }]}>
                  {PAYMENT_LABELS[expense.paymentMethod].label}
                </Text>
              </View>
            )}
          </View>
        </View>

        <Text style={[styles.amount, { color: colors.foreground }]}>
          {currencySymbol}{expense.amount.toFixed(2)}
        </Text>

        <View style={styles.actions}>
          <Pressable
            onPress={handleEdit}
            hitSlop={8}
            style={[styles.actionBtn, { backgroundColor: colors.primary + "15", borderRadius: colors.radius - 4 }]}
          >
            <Feather name="edit-2" size={14} color={colors.primary} />
          </Pressable>
          <Pressable
            onPress={handleDelete}
            hitSlop={8}
            style={[styles.actionBtn, { backgroundColor: colors.destructive + "15", borderRadius: colors.radius - 4 }]}
          >
            <Feather name="trash-2" size={14} color={colors.destructive} />
          </Pressable>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    gap: 10,
  },
  iconBox: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  info: {
    flex: 1,
  },
  description: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    marginBottom: 2,
  },
  meta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 1,
  },
  payee: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  payChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  payChipText: {
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
  amount: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  actions: {
    flexDirection: "row",
    gap: 6,
  },
  actionBtn: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
});
