import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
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

interface ExpenseCardProps {
  expense: Expense;
  currencySymbol: string;
  index: number;
}

export function ExpenseCard({ expense, currencySymbol, index }: ExpenseCardProps) {
  const colors = useColors();
  const { deleteExpense } = useExpenses();
  const scale = useSharedValue(1);

  const catColor = CATEGORY_COLORS[expense.category] || "#6b7280";
  const catIcon = CATEGORY_ICONS[expense.category] || "circle";

  const date = new Date(expense.date);
  const dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const timeStr = date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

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
        onLongPress={() => {
          if (Platform.OS !== "web") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          handleDelete();
        }}
        onPressIn={() => { scale.value = withSpring(0.97); }}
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
          </Text>
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>
            {dateStr} · {timeStr}
          </Text>
        </View>

        <Text style={[styles.amount, { color: colors.foreground }]}>
          {currencySymbol}{expense.amount.toFixed(2)}
        </Text>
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
    gap: 12,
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
  amount: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
