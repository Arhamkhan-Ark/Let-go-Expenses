import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Category, Expense, PaymentMethod, useExpenses } from "@/context/ExpenseContext";
import { useColors } from "@/hooks/useColors";

const CATEGORIES: { key: Category; label: string; icon: string }[] = [
  { key: "food", label: "Food", icon: "coffee" },
  { key: "rent", label: "Rent", icon: "home" },
  { key: "transport", label: "Transport", icon: "navigation" },
  { key: "education", label: "Education", icon: "book" },
  { key: "entertainment", label: "Fun", icon: "music" },
  { key: "health", label: "Health", icon: "heart" },
  { key: "clothing", label: "Clothing", icon: "shopping-bag" },
  { key: "other", label: "Other", icon: "more-horizontal" },
];

const PAYMENT_METHODS: { key: PaymentMethod; label: string; icon: string }[] = [
  { key: "upi", label: "UPI", icon: "smartphone" },
  { key: "card", label: "Card", icon: "credit-card" },
  { key: "cash", label: "Cash", icon: "dollar-sign" },
  { key: "netbanking", label: "Net Banking", icon: "globe" },
  { key: "other", label: "Other", icon: "more-horizontal" },
];

interface AddExpenseModalProps {
  visible: boolean;
  onClose: () => void;
  expense?: Expense;
}

export function AddExpenseModal({ visible, onClose, expense }: AddExpenseModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addExpense, editExpense, recentPayees } = useExpenses();

  const isEditing = !!expense;

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("food");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | undefined>(undefined);
  const [payee, setPayee] = useState("");

  useEffect(() => {
    if (visible) {
      if (expense) {
        setAmount(expense.amount.toString());
        setDescription(expense.description);
        setCategory(expense.category);
        setPaymentMethod(expense.paymentMethod);
        setPayee(expense.payee || "");
      } else {
        setAmount("");
        setDescription("");
        setCategory("food");
        setPaymentMethod(undefined);
        setPayee("");
      }
    }
  }, [visible, expense]);

  function handleSave() {
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) return;

    const data = {
      amount: parsed,
      category,
      description: description.trim() || CATEGORIES.find((c) => c.key === category)?.label || "Expense",
      date: isEditing ? expense!.date : new Date().toISOString(),
      paymentMethod,
      payee: payee.trim() || undefined,
    };

    if (isEditing) {
      editExpense(expense!.id, data);
    } else {
      addExpense(data);
    }

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    onClose();
  }

  const isValid = parseFloat(amount) > 0;

  const payeeSuggestions = payee.trim()
    ? recentPayees.filter(
        (p) => p.toLowerCase().includes(payee.toLowerCase()) && p.toLowerCase() !== payee.toLowerCase()
      ).slice(0, 4)
    : recentPayees.slice(0, 4);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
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

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <Text style={[styles.title, { color: colors.foreground }]}>
                {isEditing ? "Edit Expense" : "Add Expense"}
              </Text>
              <Pressable onPress={onClose} hitSlop={16}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </Pressable>
            </View>

            <View style={[styles.amountRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.currencySymbol, { color: colors.primary }]}>₹</Text>
              <TextInput
                style={[styles.amountInput, { color: colors.foreground }]}
                placeholder="0.00"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
                autoFocus
              />
            </View>

            <TextInput
              style={[
                styles.descInput,
                {
                  backgroundColor: colors.muted,
                  color: colors.foreground,
                  borderRadius: colors.radius,
                },
              ]}
              placeholder="Description (optional)"
              placeholderTextColor={colors.mutedForeground}
              value={description}
              onChangeText={setDescription}
              returnKeyType="done"
            />

            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Category</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesScroll}
            >
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat.key;
                return (
                  <Pressable
                    key={cat.key}
                    onPress={() => setCategory(cat.key)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: isSelected ? colors.primary : colors.muted,
                        borderRadius: colors.radius,
                      },
                    ]}
                  >
                    <Feather
                      name={cat.icon as any}
                      size={16}
                      color={isSelected ? colors.primaryForeground : colors.mutedForeground}
                    />
                    <Text
                      style={[
                        styles.catLabel,
                        { color: isSelected ? colors.primaryForeground : colors.mutedForeground },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Paid via</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesScroll}
            >
              {PAYMENT_METHODS.map((pm) => {
                const isSelected = paymentMethod === pm.key;
                return (
                  <Pressable
                    key={pm.key}
                    onPress={() => setPaymentMethod(isSelected ? undefined : pm.key)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: isSelected ? colors.success : colors.muted,
                        borderRadius: colors.radius,
                      },
                    ]}
                  >
                    <Feather
                      name={pm.icon as any}
                      size={16}
                      color={isSelected ? colors.successForeground : colors.mutedForeground}
                    />
                    <Text
                      style={[
                        styles.catLabel,
                        { color: isSelected ? colors.successForeground : colors.mutedForeground },
                      ]}
                    >
                      {pm.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Paid to (optional)</Text>

            <TextInput
              style={[
                styles.descInput,
                {
                  backgroundColor: colors.muted,
                  color: colors.foreground,
                  borderRadius: colors.radius,
                  marginBottom: payeeSuggestions.length > 0 ? 8 : 20,
                },
              ]}
              placeholder="e.g. Mess uncle, Ravi, Domino's"
              placeholderTextColor={colors.mutedForeground}
              value={payee}
              onChangeText={setPayee}
              returnKeyType="done"
            />

            {payeeSuggestions.length > 0 && (
              <View style={styles.suggestionsRow}>
                {payeeSuggestions.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => setPayee(p)}
                    style={[
                      styles.suggestion,
                      { backgroundColor: colors.secondary, borderRadius: colors.radius - 4 },
                    ]}
                  >
                    <Feather name="user" size={11} color={colors.secondaryForeground} />
                    <Text style={[styles.suggestionText, { color: colors.secondaryForeground }]}>
                      {p}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            <Pressable
              onPress={handleSave}
              disabled={!isValid}
              style={[
                styles.addBtn,
                {
                  backgroundColor: isValid ? colors.primary : colors.muted,
                  borderRadius: colors.radius,
                  marginTop: payeeSuggestions.length > 0 ? 16 : 0,
                },
              ]}
            >
              <Feather
                name={isEditing ? "check" : "plus"}
                size={18}
                color={isValid ? colors.primaryForeground : colors.mutedForeground}
              />
              <Text style={[styles.addBtnText, { color: isValid ? colors.primaryForeground : colors.mutedForeground }]}>
                {isEditing ? "Save Changes" : "Add Expense"}
              </Text>
            </Pressable>
          </ScrollView>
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
    maxHeight: "92%",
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
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    marginBottom: 20,
    paddingBottom: 8,
  },
  currencySymbol: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    marginRight: 4,
  },
  amountInput: {
    fontSize: 48,
    fontFamily: "Inter_700Bold",
    flex: 1,
    padding: 0,
  },
  descInput: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    padding: 14,
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  categoriesScroll: {
    gap: 8,
    paddingBottom: 4,
    marginBottom: 20,
  },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  catLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  suggestionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 4,
  },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  suggestionText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
  },
  addBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
