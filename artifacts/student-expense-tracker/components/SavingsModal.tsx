import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useExpenses } from "@/context/ExpenseContext";
import { useColors } from "@/hooks/useColors";

interface SavingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export function SavingsModal({ visible, onClose }: SavingsModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addToSavings, profile } = useExpenses();
  const [amount, setAmount] = useState("");

  const currencySymbol =
    profile.currency === "INR" ? "₹" : profile.currency === "USD" ? "$" : profile.currency === "EUR" ? "€" : profile.currency === "GBP" ? "£" : profile.currency;

  const progress = Math.min(profile.savings / Math.max(1, profile.savingsGoal), 1);

  function handleSave() {
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) return;
    addToSavings(parsed);
    setAmount("");
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderRadius: colors.radius * 2,
              paddingBottom: Math.max(insets.bottom, 20) + 12,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.foreground }]}>Savings Vault</Text>
            <Pressable onPress={onClose} hitSlop={16}>
              <Feather name="x" size={22} color={colors.mutedForeground} />
            </Pressable>
          </View>

          <View style={[styles.goalCard, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
            <View style={styles.goalRow}>
              <Feather name="target" size={16} color={colors.primary} />
              <Text style={[styles.goalName, { color: colors.foreground }]}>{profile.savingsGoalName}</Text>
            </View>
            <View style={styles.amountRow}>
              <Text style={[styles.savedAmount, { color: colors.primary }]}>
                {currencySymbol}{profile.savings.toFixed(2)}
              </Text>
              <Text style={[styles.goalAmount, { color: colors.mutedForeground }]}>
                / {currencySymbol}{profile.savingsGoal.toFixed(2)}
              </Text>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
              <View
                style={[
                  styles.progressFill,
                  { backgroundColor: colors.success, width: `${progress * 100}%` as any, borderRadius: 4 },
                ]}
              />
            </View>
            <Text style={[styles.progressText, { color: colors.mutedForeground }]}>
              {(progress * 100).toFixed(1)}% of goal reached
            </Text>
          </View>

          <Text style={[styles.label, { color: colors.mutedForeground }]}>Add to savings</Text>

          <View style={[styles.inputRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.currSymbol, { color: colors.primary }]}>{currencySymbol}</Text>
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              placeholder="0.00"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
              autoFocus
            />
          </View>

          <Pressable
            onPress={handleSave}
            disabled={!(parseFloat(amount) > 0)}
            style={[
              styles.btn,
              {
                backgroundColor: parseFloat(amount) > 0 ? colors.success : colors.muted,
                borderRadius: colors.radius,
              },
            ]}
          >
            <Feather name="arrow-up-circle" size={18} color={parseFloat(amount) > 0 ? "#fff" : colors.mutedForeground} />
            <Text style={[styles.btnText, { color: parseFloat(amount) > 0 ? "#fff" : colors.mutedForeground }]}>
              Add to Vault
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  sheet: {
    paddingHorizontal: 20,
    paddingTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 16,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  goalCard: {
    padding: 16,
    marginBottom: 20,
  },
  goalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  goalName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
    marginBottom: 10,
  },
  savedAmount: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
  goalAmount: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 6,
  },
  progressFill: {
    height: "100%",
  },
  progressText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    marginBottom: 20,
    paddingBottom: 8,
  },
  currSymbol: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    marginRight: 4,
  },
  input: {
    fontSize: 44,
    fontFamily: "Inter_700Bold",
    flex: 1,
    padding: 0,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
  },
  btnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
