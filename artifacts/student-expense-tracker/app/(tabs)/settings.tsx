import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useExpenses } from "@/context/ExpenseContext";
import { useColors } from "@/hooks/useColors";

const CURRENCIES = ["INR", "USD", "EUR", "GBP", "PKR", "AED", "SAR"];

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, updateProfile, generateParentCode } = useExpenses();

  const [name, setName] = useState(profile.name);
  const [weeklyLimit, setWeeklyLimit] = useState(profile.weeklyLimit.toString());
  const [monthlyLimit, setMonthlyLimit] = useState(profile.monthlyLimit.toString());

  const [currency, setCurrency] = useState(profile.currency);
  const [customAdvice, setCustomAdvice] = useState(profile.customAdvice);
  const [savingsGoalName, setSavingsGoalName] = useState(profile.savingsGoalName);
  const [savingsGoal, setSavingsGoal] = useState(profile.savingsGoal.toString());
  const [showParentCode, setShowParentCode] = useState(false);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 + 84 : insets.bottom + 100;

  function handleSave() {
    const weekly = parseFloat(weeklyLimit);
    const monthly = parseFloat(monthlyLimit);
    if (isNaN(weekly) || isNaN(monthly)) return;

    updateProfile({
      name: name.trim() || "Student",
      currency,
      weeklyLimit: weekly,
      monthlyLimit: monthly,
      customAdvice: profile.isPro ? customAdvice : profile.customAdvice,
      savingsGoalName: savingsGoalName.trim() || profile.savingsGoalName,
      savingsGoal: parseFloat(savingsGoal) || profile.savingsGoal,
    });

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    if (Platform.OS === "web") {
      alert("Settings saved!");
    } else {
      Alert.alert("Saved", "Your settings have been updated.");
    }
  }

  function handleGenerateCode() {
    generateParentCode();
    setShowParentCode(true);
  }

  function handleUpgradePro() {
    if (Platform.OS === "web") {
      alert("Pro plan coming soon! This would open in-app purchase.");
    } else {
      Alert.alert(
        "Upgrade to Pro",
        "Pro plan includes:\n\n• Personalized financial advice\n• Savings vault with goals\n• Advanced spending analytics\n\nPrice: $3.99/month",
        [
          { text: "Maybe Later", style: "cancel" },
          {
            text: "Upgrade",
            onPress: () => updateProfile({ isPro: true }),
          },
        ]
      );
    }
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: bottomPad }}>
        {!profile.isPro && (
          <Pressable
            onPress={handleUpgradePro}
            style={[styles.proCard, { backgroundColor: colors.primary, margin: 16, borderRadius: colors.radius * 1.5 }]}
          >
            <View style={styles.proCardInner}>
              <View>
                <Text style={[styles.proTitle, { color: colors.primaryForeground }]}>Unlock Pro</Text>
                <Text style={[styles.proSub, { color: colors.primaryForeground + "cc" }]}>
                  Personalized advice · Savings vault · Analytics
                </Text>
              </View>
              <View style={[styles.proBadge, { backgroundColor: colors.primaryForeground + "20" }]}>
                <Feather name="star" size={16} color={colors.primaryForeground} />
                <Text style={[styles.proBadgeText, { color: colors.primaryForeground }]}>PRO</Text>
              </View>
            </View>
          </Pressable>
        )}

        {profile.isPro && (
          <View style={[styles.proBanner, { backgroundColor: colors.success + "15", margin: 16, borderRadius: colors.radius, borderColor: colors.success + "40" }]}>
            <Feather name="check-circle" size={16} color={colors.success} />
            <Text style={[styles.proBannerText, { color: colors.success }]}>Pro plan active</Text>
          </View>
        )}

        <Section title="Profile" colors={colors}>
          <Field label="Your Name" colors={colors}>
            <TextInput
              style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, borderRadius: colors.radius }]}
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              placeholderTextColor={colors.mutedForeground}
            />
          </Field>
          <Field label="Currency" colors={colors}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.currencyRow}>
              {CURRENCIES.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setCurrency(c)}
                  style={[
                    styles.currencyChip,
                    {
                      backgroundColor: currency === c ? colors.primary : colors.muted,
                      borderRadius: colors.radius - 4,
                    },
                  ]}
                >
                  <Text style={[styles.currencyLabel, { color: currency === c ? colors.primaryForeground : colors.mutedForeground }]}>
                    {c}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </Field>
        </Section>

        <Section title="Budget Limits" colors={colors}>
          <Field label="Weekly Limit" colors={colors}>
            <TextInput
              style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, borderRadius: colors.radius }]}
              value={weeklyLimit}
              onChangeText={setWeeklyLimit}
              keyboardType="decimal-pad"
              placeholder="200"
              placeholderTextColor={colors.mutedForeground}
            />
          </Field>
          <Field label="Monthly Limit" colors={colors}>
            <TextInput
              style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, borderRadius: colors.radius }]}
              value={monthlyLimit}
              onChangeText={setMonthlyLimit}
              keyboardType="decimal-pad"
              placeholder="800"
              placeholderTextColor={colors.mutedForeground}
            />
          </Field>
        </Section>

        <Section title="Parent / Guardian Access" colors={colors}>
          <View style={[styles.parentDesc, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
            <Feather name="info" size={14} color={colors.mutedForeground} />
            <Text style={[styles.parentDescText, { color: colors.mutedForeground }]}>
              Share this code with your parent/guardian so they can view your expenses (read-only access).
            </Text>
          </View>
          {profile.parentCode ? (
            <View style={[styles.codeBox, { backgroundColor: colors.secondary, borderRadius: colors.radius }]}>
              <Text style={[styles.codeLabel, { color: colors.mutedForeground }]}>Access Code</Text>
              <Text style={[styles.code, { color: colors.primary }]}>
                {showParentCode ? profile.parentCode : "••••••"}
              </Text>
              <Pressable onPress={() => setShowParentCode((v) => !v)}>
                <Feather name={showParentCode ? "eye-off" : "eye"} size={20} color={colors.mutedForeground} />
              </Pressable>
            </View>
          ) : null}
          <Pressable
            onPress={handleGenerateCode}
            style={[styles.outlineBtn, { borderColor: colors.primary, borderRadius: colors.radius }]}
          >
            <Feather name="refresh-cw" size={16} color={colors.primary} />
            <Text style={[styles.outlineBtnText, { color: colors.primary }]}>
              {profile.parentCode ? "Regenerate Code" : "Generate Code"}
            </Text>
          </Pressable>
        </Section>

        {profile.isPro && (
          <>
            <Section title="Personalized Advice" colors={colors}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
                Write your own financial reminder (shown in alerts)
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  { color: colors.foreground, borderColor: colors.border, borderRadius: colors.radius },
                ]}
                value={customAdvice}
                onChangeText={setCustomAdvice}
                multiline
                numberOfLines={4}
                placeholder="e.g. Save 20% of every allowance for your future goals..."
                placeholderTextColor={colors.mutedForeground}
              />
            </Section>

            <Section title="Savings Goal" colors={colors}>
              <Field label="Goal Name" colors={colors}>
                <TextInput
                  style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, borderRadius: colors.radius }]}
                  value={savingsGoalName}
                  onChangeText={setSavingsGoalName}
                  placeholder="Emergency Fund"
                  placeholderTextColor={colors.mutedForeground}
                />
              </Field>
              <Field label="Target Amount" colors={colors}>
                <TextInput
                  style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, borderRadius: colors.radius }]}
                  value={savingsGoal}
                  onChangeText={setSavingsGoal}
                  keyboardType="decimal-pad"
                  placeholder="1000"
                  placeholderTextColor={colors.mutedForeground}
                />
              </Field>
            </Section>
          </>
        )}

        <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
          <Pressable
            onPress={handleSave}
            style={[styles.saveBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
          >
            <Feather name="check" size={18} color={colors.primaryForeground} />
            <Text style={[styles.saveBtnText, { color: colors.primaryForeground }]}>Save Settings</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function Section({ title, children, colors }: { title: string; children: React.ReactNode; colors: any }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{title.toUpperCase()}</Text>
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
        {children}
      </View>
    </View>
  );
}

function Field({ label, children, colors }: { label: string; children: React.ReactNode; colors: any }) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    paddingTop: 12,
  },
  proCard: {
    padding: 20,
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  proCardInner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  proTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  proSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  proBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  proBadgeText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  proBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  proBannerText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionCard: {
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  textInput: {
    borderWidth: 1,
    padding: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  textArea: {
    borderWidth: 1,
    padding: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    minHeight: 100,
    textAlignVertical: "top",
  },
  currencyRow: {
    gap: 8,
  },
  currencyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  currencyLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  parentDesc: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    alignItems: "flex-start",
  },
  parentDescText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 20,
  },
  codeBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  codeLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  code: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: 4,
  },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderWidth: 1.5,
  },
  outlineBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
  },
  saveBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
