import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useExpenses } from "@/context/ExpenseContext";
import { useColors } from "@/hooks/useColors";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const { profile, expenses, updateProfile, generateParentCode } = useExpenses();

  const [name, setName] = useState(profile.name);
  const [weeklyLimit, setWeeklyLimit] = useState(profile.weeklyLimit.toString());
  const [monthlyLimit, setMonthlyLimit] = useState(profile.monthlyLimit.toString());

  const [customAdvice, setCustomAdvice] = useState(profile.customAdvice);
  const [savingsGoalName, setSavingsGoalName] = useState(profile.savingsGoalName);
  const [savingsGoal, setSavingsGoal] = useState(profile.savingsGoal.toString());
  const [showParentCode, setShowParentCode] = useState(false);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 + 84 : insets.bottom + 100;

  const totalTracked = expenses.reduce((s, e) => s + e.amount, 0);
  const initial = (profile.name || "S").trim().charAt(0).toUpperCase();

  const heroGradient = isDark
    ? ["#312e81", "#7c3aed", "#0f0f1a"] as const
    : ["#a5b4fc", "#c4b5fd", "#fbcfe8"] as const;

  const onHeroColor = isDark ? "#ffffff" : "#1e1b4b";
  const onHeroSub = isDark ? "rgba(255,255,255,0.75)" : "rgba(30,27,75,0.7)";

  function handleSave() {
    const weekly = parseFloat(weeklyLimit);
    const monthly = parseFloat(monthlyLimit);
    if (isNaN(weekly) || isNaN(monthly)) return;

    updateProfile({
      name: name.trim() || "Student",
      currency: "INR",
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
      const ok = confirm("Unlock Pro? Get personalized advice, savings vault, and analytics.");
      if (ok) updateProfile({ isPro: true });
    } else {
      Alert.alert(
        "Upgrade to Pro",
        "Pro plan includes:\n\n• Personalized financial advice\n• Savings vault with goals\n• Advanced spending analytics\n\nPrice: ₹299/month",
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
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomPad }}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { paddingTop: topPad + 12 }]}
        >
          <Animated.View entering={FadeInDown.duration(400)}>
            <View style={styles.heroTop}>
              <View style={[styles.avatar, { backgroundColor: isDark ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.55)" }]}>
                <Text style={[styles.avatarText, { color: onHeroColor }]}>{initial}</Text>
              </View>
              <View style={styles.heroInfo}>
                <Text style={[styles.heroName, { color: onHeroColor }]} numberOfLines={1}>
                  {profile.name || "Student"}
                </Text>
                <View style={styles.statusRow}>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: profile.isPro
                          ? "rgba(251, 191, 36, 0.25)"
                          : isDark
                          ? "rgba(255,255,255,0.18)"
                          : "rgba(255,255,255,0.55)",
                      },
                    ]}
                  >
                    <Feather
                      name={profile.isPro ? "star" : "user"}
                      size={10}
                      color={profile.isPro ? "#fbbf24" : onHeroColor}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        { color: profile.isPro ? "#fbbf24" : onHeroColor },
                      ]}
                    >
                      {profile.isPro ? "PRO MEMBER" : "FREE PLAN"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.heroStatsRow}>
              <View style={styles.heroStatBlock}>
                <Text style={[styles.heroStatValue, { color: onHeroColor }]}>
                  ₹{totalTracked.toFixed(0)}
                </Text>
                <Text style={[styles.heroStatLabel, { color: onHeroSub }]}>Tracked</Text>
              </View>
              <View style={[styles.heroStatDivider, { backgroundColor: onHeroSub }]} />
              <View style={styles.heroStatBlock}>
                <Text style={[styles.heroStatValue, { color: onHeroColor }]}>{expenses.length}</Text>
                <Text style={[styles.heroStatLabel, { color: onHeroSub }]}>Entries</Text>
              </View>
              <View style={[styles.heroStatDivider, { backgroundColor: onHeroSub }]} />
              <View style={styles.heroStatBlock}>
                <Text style={[styles.heroStatValue, { color: onHeroColor }]}>
                  ₹{profile.monthlyLimit}
                </Text>
                <Text style={[styles.heroStatLabel, { color: onHeroSub }]}>Monthly cap</Text>
              </View>
            </View>
          </Animated.View>
        </LinearGradient>

        {!profile.isPro && (
          <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.proWrap}>
            <Pressable onPress={handleUpgradePro}>
              <LinearGradient
                colors={["#f97316", "#ec4899", "#8b5cf6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.proCard}
              >
                <View style={styles.proHeader}>
                  <View style={styles.proBadge}>
                    <Feather name="zap" size={11} color="#ffffff" />
                    <Text style={styles.proBadgeText}>UNLOCK PRO</Text>
                  </View>
                  <Text style={styles.proPrice}>₹299/mo</Text>
                </View>
                <Text style={styles.proHeadline}>
                  Level up your money game ✨
                </Text>
                <View style={styles.proFeatures}>
                  {[
                    { icon: "compass", text: "Personalized advice" },
                    { icon: "archive", text: "Savings vault & goals" },
                    { icon: "trending-up", text: "Spending analytics" },
                  ].map((f) => (
                    <View key={f.text} style={styles.proFeat}>
                      <Feather name={f.icon as any} size={12} color="#ffffff" />
                      <Text style={styles.proFeatText}>{f.text}</Text>
                    </View>
                  ))}
                </View>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        )}

        {profile.isPro && (
          <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.proWrap}>
            <View style={[styles.proActiveCard, { backgroundColor: colors.success + "15", borderColor: colors.success + "40" }]}>
              <View style={[styles.proActiveIcon, { backgroundColor: colors.success + "25" }]}>
                <Feather name="check" size={16} color={colors.success} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.proActiveTitle, { color: colors.success }]}>Pro is active</Text>
                <Text style={[styles.proActiveSub, { color: colors.mutedForeground }]}>
                  Enjoy your premium features
                </Text>
              </View>
            </View>
          </Animated.View>
        )}

        <SectionTitle title="Profile" colors={colors} />
        <Card colors={colors}>
          <ListRow icon="user" iconBg="#6366f1" label="Your Name" colors={colors}>
            <TextInput
              style={[styles.inlineInput, { color: colors.foreground }]}
              value={name}
              onChangeText={setName}
              placeholder="Student"
              placeholderTextColor={colors.mutedForeground}
            />
          </ListRow>
        </Card>

        <SectionTitle title="Spending Limits" colors={colors} />
        <Card colors={colors}>
          <ListRow icon="calendar" iconBg="#ec4899" label="Weekly cap" colors={colors}>
            <View style={styles.amountInputRow}>
              <Text style={[styles.amountPrefix, { color: colors.mutedForeground }]}>₹</Text>
              <TextInput
                style={[styles.inlineInput, styles.inlineAmount, { color: colors.foreground }]}
                value={weeklyLimit}
                onChangeText={setWeeklyLimit}
                keyboardType="decimal-pad"
                placeholder="2000"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
          </ListRow>
          <Divider colors={colors} />
          <ListRow icon="bar-chart-2" iconBg="#8b5cf6" label="Monthly cap" colors={colors}>
            <View style={styles.amountInputRow}>
              <Text style={[styles.amountPrefix, { color: colors.mutedForeground }]}>₹</Text>
              <TextInput
                style={[styles.inlineInput, styles.inlineAmount, { color: colors.foreground }]}
                value={monthlyLimit}
                onChangeText={setMonthlyLimit}
                keyboardType="decimal-pad"
                placeholder="8000"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
          </ListRow>
        </Card>

        <SectionTitle title="Parent / Guardian" colors={colors} />
        <Card colors={colors}>
          <View style={styles.parentBox}>
            <Feather name="info" size={13} color={colors.mutedForeground} />
            <Text style={[styles.parentText, { color: colors.mutedForeground }]}>
              Share this code with your parent so they can view your spending (read-only).
            </Text>
          </View>

          {profile.parentCode ? (
            <>
              <Divider colors={colors} />
              <View style={styles.codeRow}>
                <View>
                  <Text style={[styles.codeLabel, { color: colors.mutedForeground }]}>ACCESS CODE</Text>
                  <Text style={[styles.code, { color: colors.primary }]}>
                    {showParentCode ? profile.parentCode : "••••••"}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setShowParentCode((v) => !v)}
                  hitSlop={12}
                  style={[styles.iconBtn, { backgroundColor: colors.muted }]}
                >
                  <Feather
                    name={showParentCode ? "eye-off" : "eye"}
                    size={16}
                    color={colors.foreground}
                  />
                </Pressable>
              </View>
            </>
          ) : null}

          <Divider colors={colors} />
          <Pressable onPress={handleGenerateCode} style={styles.actionRow}>
            <View style={[styles.iconCircle, { backgroundColor: colors.primary + "20" }]}>
              <Feather name="refresh-cw" size={14} color={colors.primary} />
            </View>
            <Text style={[styles.actionText, { color: colors.primary }]}>
              {profile.parentCode ? "Generate new code" : "Generate code"}
            </Text>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </Pressable>

          <Divider colors={colors} />
          <Pressable onPress={() => router.push("/parent")} style={styles.actionRow}>
            <View style={[styles.iconCircle, { backgroundColor: "#8b5cf620" }]}>
              <Feather name="users" size={14} color="#8b5cf6" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionText, { color: "#8b5cf6" }]}>
                {profile.parentLinkedAt > 0 ? "Open Parent Mode" : "I'm a parent — enter code"}
              </Text>
              {profile.parentLinkedAt > 0 && (
                <View style={styles.linkedRow}>
                  <View style={styles.linkedDot} />
                  <Text style={[styles.linkedText, { color: colors.mutedForeground }]}>
                    Parent linked · alerts {profile.parentNotificationsEnabled ? "ON" : "OFF"}
                  </Text>
                </View>
              )}
            </View>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </Pressable>
        </Card>

        {profile.isPro && (
          <>
            <SectionTitle title="Personalized Advice" colors={colors} />
            <Card colors={colors}>
              <Text style={[styles.cardHelpText, { color: colors.mutedForeground }]}>
                Write a reminder you'll see when you cross your limit.
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    color: colors.foreground,
                    backgroundColor: colors.muted,
                    borderRadius: colors.radius,
                  },
                ]}
                value={customAdvice}
                onChangeText={setCustomAdvice}
                multiline
                numberOfLines={4}
                placeholder="e.g. Save 20% of every allowance for your future goals…"
                placeholderTextColor={colors.mutedForeground}
              />
            </Card>

            <SectionTitle title="Savings Goal" colors={colors} />
            <Card colors={colors}>
              <ListRow icon="target" iconBg="#10b981" label="Goal" colors={colors}>
                <TextInput
                  style={[styles.inlineInput, { color: colors.foreground }]}
                  value={savingsGoalName}
                  onChangeText={setSavingsGoalName}
                  placeholder="Emergency Fund"
                  placeholderTextColor={colors.mutedForeground}
                />
              </ListRow>
              <Divider colors={colors} />
              <ListRow icon="flag" iconBg="#f59e0b" label="Target" colors={colors}>
                <View style={styles.amountInputRow}>
                  <Text style={[styles.amountPrefix, { color: colors.mutedForeground }]}>₹</Text>
                  <TextInput
                    style={[styles.inlineInput, styles.inlineAmount, { color: colors.foreground }]}
                    value={savingsGoal}
                    onChangeText={setSavingsGoal}
                    keyboardType="decimal-pad"
                    placeholder="10000"
                    placeholderTextColor={colors.mutedForeground}
                  />
                </View>
              </ListRow>
            </Card>
          </>
        )}

        <View style={styles.saveWrap}>
          <Pressable onPress={handleSave}>
            <LinearGradient
              colors={["#6366f1", "#8b5cf6"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.saveBtn, { borderRadius: colors.radius }]}
            >
              <Feather name="check" size={18} color="#ffffff" />
              <Text style={styles.saveBtnText}>Save Settings</Text>
            </LinearGradient>
          </Pressable>
        </View>

        <Text style={[styles.footerText, { color: colors.mutedForeground }]}>
          Made with ❤ for Indian students
        </Text>
      </ScrollView>
    </View>
  );
}

function SectionTitle({ title, colors }: { title: string; colors: any }) {
  return (
    <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
      {title.toUpperCase()}
    </Text>
  );
}

function Card({ children, colors }: { children: React.ReactNode; colors: any }) {
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: colors.radius * 1.3,
        },
      ]}
    >
      {children}
    </View>
  );
}

function ListRow({
  icon,
  iconBg,
  label,
  children,
  colors,
}: {
  icon: string;
  iconBg: string;
  label: string;
  children: React.ReactNode;
  colors: any;
}) {
  return (
    <View style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: iconBg + "22" }]}>
        <Feather name={icon as any} size={15} color={iconBg} />
      </View>
      <Text style={[styles.rowLabel, { color: colors.foreground }]}>{label}</Text>
      <View style={{ flex: 1, alignItems: "flex-end" }}>{children}</View>
    </View>
  );
}

function Divider({ colors }: { colors: any }) {
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 18,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  heroInfo: {
    flex: 1,
  },
  heroName: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  statusRow: {
    flexDirection: "row",
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.8,
  },
  heroStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 4,
  },
  heroStatBlock: {
    flex: 1,
    paddingHorizontal: 4,
  },
  heroStatValue: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  heroStatLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
    marginTop: 2,
  },
  heroStatDivider: {
    width: 1,
    height: 28,
    opacity: 0.3,
  },
  proWrap: {
    paddingHorizontal: 16,
    marginTop: -12,
    marginBottom: 18,
  },
  proCard: {
    padding: 18,
    borderRadius: 18,
    shadowColor: "#ec4899",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  proHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  proBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  proBadgeText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    letterSpacing: 0.8,
  },
  proPrice: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    opacity: 0.9,
  },
  proHeadline: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  proFeatures: {
    gap: 6,
  },
  proFeat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  proFeatText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: "#ffffff",
    opacity: 0.95,
  },
  proActiveCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  proActiveIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  proActiveTitle: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  proActiveSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.4,
    marginHorizontal: 20,
    marginBottom: 8,
    marginTop: 4,
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  rowLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 58,
    opacity: 0.6,
  },
  inlineInput: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    textAlign: "right",
    minWidth: 80,
    padding: 0,
  },
  inlineAmount: {
    fontFamily: "Inter_700Bold",
    minWidth: 60,
  },
  amountInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  amountPrefix: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  parentBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  parentText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  codeLabel: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
    marginBottom: 4,
  },
  code: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: 4,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  actionText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  linkedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  linkedDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#10b981",
  },
  linkedText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  cardHelpText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 8,
    lineHeight: 18,
  },
  textArea: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    padding: 12,
    minHeight: 90,
    marginHorizontal: 14,
    marginBottom: 14,
    textAlignVertical: "top",
  },
  saveWrap: {
    paddingHorizontal: 16,
    marginTop: 4,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    shadowColor: "#6366f1",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  saveBtnText: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    letterSpacing: 0.3,
  },
  footerText: {
    textAlign: "center",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginTop: 24,
  },
});
