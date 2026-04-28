import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useExpenses } from "@/context/ExpenseContext";
import { useColors } from "@/hooks/useColors";
import { ensureNotificationPermission, sendLocalNotification } from "@/lib/notify";

const CODE_LEN = 6;

function buzz(s: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) {
  if (Platform.OS !== "web") Haptics.impactAsync(s);
}

export default function ParentScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  const {
    profile,
    expenses,
    weeklyTotal,
    monthlyTotal,
    updateProfile,
    linkParent,
    unlinkParent,
    setParentNotifications,
  } = useExpenses();

  const isLinked = profile.parentLinkedAt > 0;
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [weekly, setWeekly] = useState(profile.weeklyLimit.toString());
  const [monthly, setMonthly] = useState(profile.monthlyLimit.toString());
  const inputRef = useRef<TextInput>(null);
  const shake = useSharedValue(0);

  const heroGradient = isDark
    ? (["#0f0f1a", "#312e81", "#7c3aed"] as const)
    : (["#fbcfe8", "#c4b5fd", "#a5b4fc"] as const);
  const onHero = isDark ? "#ffffff" : "#1e1b4b";
  const onHeroSub = isDark ? "rgba(255,255,255,0.7)" : "rgba(30,27,75,0.7)";

  const weeklyPct = profile.weeklyLimit > 0 ? Math.min(1, weeklyTotal / profile.weeklyLimit) : 0;
  const monthlyPct = profile.monthlyLimit > 0 ? Math.min(1, monthlyTotal / profile.monthlyLimit) : 0;

  const recentExpenses = useMemo(() => expenses.slice(0, 5), [expenses]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  const triggerShake = () => {
    shake.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(-6, { duration: 50 }),
      withTiming(6, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
  };

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/settings");
  }

  function tryUnlock(value: string) {
    const expected = profile.parentCode?.toUpperCase() || "";
    if (!expected) {
      setError("No code has been generated yet. Ask your child to generate a code first.");
      triggerShake();
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (value.toUpperCase() === expected) {
      linkParent();
      buzz(Haptics.ImpactFeedbackStyle.Medium);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      setError("That code doesn't match. Double-check with your child.");
      triggerShake();
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setTimeout(() => setCode(""), 250);
    }
  }

  function onCodeChange(v: string) {
    const cleaned = v.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, CODE_LEN);
    setCode(cleaned);
    setError(null);
    if (cleaned.length === CODE_LEN) {
      setTimeout(() => tryUnlock(cleaned), 80);
    }
  }

  async function onToggleNotifications(v: boolean) {
    if (v) {
      const ok = await ensureNotificationPermission();
      if (!ok) {
        if (Platform.OS === "web") {
          alert("Notifications are blocked in your browser. Allow notifications to get alerts.");
        } else {
          Alert.alert(
            "Permission needed",
            "Allow notifications in your phone's settings so we can ping you when limits are crossed."
          );
        }
        return;
      }
    }
    setParentNotifications(v);
  }

  function saveLimits() {
    const w = parseFloat(weekly);
    const m = parseFloat(monthly);
    if (isNaN(w) || isNaN(m) || w <= 0 || m <= 0) {
      if (Platform.OS === "web") alert("Enter valid amounts greater than 0.");
      else Alert.alert("Invalid amount", "Enter valid amounts greater than 0.");
      return;
    }
    updateProfile({ weeklyLimit: w, monthlyLimit: m });
    buzz(Haptics.ImpactFeedbackStyle.Medium);
    if (Platform.OS === "web") alert("Limits updated.");
    else Alert.alert("Saved", "New limits are now active for your child.");
  }

  async function sendTest() {
    const ok = await ensureNotificationPermission();
    if (!ok) {
      if (Platform.OS === "web") {
        alert("Notifications blocked. Allow them in browser settings.");
      } else {
        Alert.alert("Permission needed", "Allow notifications first.");
      }
      return;
    }
    await sendLocalNotification(
      "Test alert ✅",
      "This is how you'll be notified when limits are crossed."
    );
    buzz();
  }

  function exitParentMode() {
    if (Platform.OS === "web") {
      const ok = confirm("Exit Parent Mode? You'll need the code again to come back.");
      if (ok) {
        unlinkParent();
        close();
      }
    } else {
      Alert.alert(
        "Exit Parent Mode?",
        "You'll need the code again to come back.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Exit",
            style: "destructive",
            onPress: () => {
              unlinkParent();
              close();
            },
          },
        ]
      );
    }
  }

  const slots = Array.from({ length: CODE_LEN });

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 14 }]}
      >
        <View style={styles.heroBar}>
          <Pressable
            onPress={close}
            hitSlop={12}
            style={[styles.iconBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.55)" }]}
          >
            <Feather name="x" size={18} color={onHero} />
          </Pressable>
          <View style={styles.heroPill}>
            <Feather name="users" size={11} color={onHero} />
            <Text style={[styles.heroPillText, { color: onHero }]}>PARENT MODE</Text>
          </View>
          <View style={{ width: 36 }} />
        </View>

        <Text style={[styles.heroTitle, { color: onHero }]}>
          {isLinked ? "Welcome, Parent 👋" : "Enter your code"}
        </Text>
        <Text style={[styles.heroSub, { color: onHeroSub }]}>
          {isLinked
            ? `You're watching over ${profile.name || "your child"}'s spending`
            : "Use the 6-character code your child shared with you"}
        </Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!isLinked && (
          <Animated.View entering={FadeInDown.duration(350)} style={styles.codeCardWrap}>
            <View style={[styles.codeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Animated.View style={[styles.slotsRow, animStyle]}>
                {slots.map((_, i) => {
                  const ch = code[i] || "";
                  const filled = !!ch;
                  return (
                    <Pressable key={i} onPress={() => inputRef.current?.focus()} style={[
                      styles.slot,
                      {
                        backgroundColor: filled ? colors.primary + "12" : colors.muted,
                        borderColor: filled ? colors.primary : colors.border,
                      },
                    ]}>
                      <Text style={[styles.slotChar, { color: colors.foreground }]}>{ch}</Text>
                    </Pressable>
                  );
                })}
              </Animated.View>

              <TextInput
                ref={inputRef}
                value={code}
                onChangeText={onCodeChange}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={CODE_LEN}
                style={styles.hiddenInput}
                autoFocus
              />

              <Text
                style={[
                  styles.errorText,
                  { color: error ? colors.destructive : "transparent" },
                ]}
              >
                {error || " "}
              </Text>

              <Pressable
                onPress={() => inputRef.current?.focus()}
                style={[styles.tapHint, { backgroundColor: colors.muted }]}
              >
                <Feather name="edit-3" size={13} color={colors.mutedForeground} />
                <Text style={[styles.tapHintText, { color: colors.mutedForeground }]}>
                  Tap a box to start typing
                </Text>
              </Pressable>
            </View>

            <View style={[styles.helpBox, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
              <Feather name="info" size={13} color={colors.mutedForeground} />
              <Text style={[styles.helpText, { color: colors.mutedForeground }]}>
                Ask your child to open Settings → Parent / Guardian → Generate code, then share the 6-character code with you.
              </Text>
            </View>
          </Animated.View>
        )}

        {isLinked && (
          <Animated.View entering={FadeIn.duration(350)}>
            <SectionTitle title="This week's spending" colors={colors} />
            <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius * 1.3 }]}>
              <View style={styles.statRow}>
                <Text style={[styles.statValue, { color: colors.foreground }]}>
                  ₹{weeklyTotal.toFixed(0)}
                </Text>
                <Text style={[styles.statCap, { color: colors.mutedForeground }]}>
                  / ₹{profile.weeklyLimit}
                </Text>
              </View>
              <ProgressBar pct={weeklyPct} color={weeklyPct >= 1 ? colors.destructive : "#ec4899"} bg={colors.muted} />
              <Text style={[styles.statSub, { color: weeklyPct >= 1 ? colors.destructive : colors.mutedForeground }]}>
                {weeklyPct >= 1 ? "⚠ Over the weekly limit" : `${Math.round(weeklyPct * 100)}% used`}
              </Text>
            </View>

            <SectionTitle title="This month" colors={colors} />
            <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius * 1.3 }]}>
              <View style={styles.statRow}>
                <Text style={[styles.statValue, { color: colors.foreground }]}>
                  ₹{monthlyTotal.toFixed(0)}
                </Text>
                <Text style={[styles.statCap, { color: colors.mutedForeground }]}>
                  / ₹{profile.monthlyLimit}
                </Text>
              </View>
              <ProgressBar pct={monthlyPct} color={monthlyPct >= 1 ? colors.destructive : "#8b5cf6"} bg={colors.muted} />
              <Text style={[styles.statSub, { color: monthlyPct >= 1 ? colors.destructive : colors.mutedForeground }]}>
                {monthlyPct >= 1 ? "⚠ Over the monthly limit" : `${Math.round(monthlyPct * 100)}% used`}
              </Text>
            </View>

            <SectionTitle title="Set spending limits" colors={colors} />
            <View style={[styles.cardBox, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius * 1.3 }]}>
              <LimitRow
                icon="calendar"
                color="#ec4899"
                label="Weekly cap"
                value={weekly}
                onChange={setWeekly}
                colors={colors}
              />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <LimitRow
                icon="bar-chart-2"
                color="#8b5cf6"
                label="Monthly cap"
                value={monthly}
                onChange={setMonthly}
                colors={colors}
              />
              <Pressable onPress={saveLimits}>
                <LinearGradient
                  colors={["#6366f1", "#8b5cf6"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.saveBtn, { borderRadius: colors.radius }]}
                >
                  <Feather name="check" size={16} color="#ffffff" />
                  <Text style={styles.saveBtnText}>Update limits</Text>
                </LinearGradient>
              </Pressable>
            </View>

            <SectionTitle title="Notifications" colors={colors} />
            <View style={[styles.cardBox, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius * 1.3 }]}>
              <View style={styles.notifRow}>
                <View style={[styles.notifIcon, { backgroundColor: "#f59e0b22" }]}>
                  <Feather name="bell" size={16} color="#f59e0b" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.notifTitle, { color: colors.foreground }]}>
                    Alert me when limits are crossed
                  </Text>
                  <Text style={[styles.notifSub, { color: colors.mutedForeground }]}>
                    You'll be reminded the moment {profile.name || "your child"} crosses the weekly or monthly cap.
                  </Text>
                </View>
                <Switch
                  value={profile.parentNotificationsEnabled}
                  onValueChange={onToggleNotifications}
                  trackColor={{ false: colors.muted, true: "#8b5cf6" }}
                  thumbColor="#ffffff"
                />
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Pressable onPress={sendTest} style={styles.testRow}>
                <View style={[styles.notifIcon, { backgroundColor: "#10b98122" }]}>
                  <Feather name="zap" size={16} color="#10b981" />
                </View>
                <Text style={[styles.testText, { color: colors.foreground }]}>Send test notification</Text>
                <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
              </Pressable>
            </View>

            {recentExpenses.length > 0 && (
              <>
                <SectionTitle title="Recent spending" colors={colors} />
                <View style={[styles.cardBox, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius * 1.3, padding: 0 }]}>
                  {recentExpenses.map((e, i) => (
                    <View key={e.id}>
                      <View style={styles.expRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.expDesc, { color: colors.foreground }]} numberOfLines={1}>
                            {e.description || e.category}
                          </Text>
                          <Text style={[styles.expMeta, { color: colors.mutedForeground }]}>
                            {new Date(e.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {e.category}
                          </Text>
                        </View>
                        <Text style={[styles.expAmount, { color: colors.foreground }]}>
                          ₹{e.amount.toFixed(0)}
                        </Text>
                      </View>
                      {i < recentExpenses.length - 1 && (
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                      )}
                    </View>
                  ))}
                </View>
              </>
            )}

            <Pressable onPress={exitParentMode} style={styles.exitBtn}>
              <Feather name="log-out" size={14} color={colors.destructive} />
              <Text style={[styles.exitText, { color: colors.destructive }]}>Exit Parent Mode</Text>
            </Pressable>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

function SectionTitle({ title, colors }: { title: string; colors: any }) {
  return <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{title.toUpperCase()}</Text>;
}

function ProgressBar({ pct, color, bg }: { pct: number; color: string; bg: string }) {
  return (
    <View style={[styles.barBg, { backgroundColor: bg }]}>
      <View style={[styles.barFill, { width: `${Math.max(2, pct * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

function LimitRow({
  icon,
  color,
  label,
  value,
  onChange,
  colors,
}: {
  icon: string;
  color: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  colors: any;
}) {
  return (
    <View style={styles.limitRow}>
      <View style={[styles.notifIcon, { backgroundColor: color + "22" }]}>
        <Feather name={icon as any} size={15} color={color} />
      </View>
      <Text style={[styles.notifTitle, { color: colors.foreground, flex: 1 }]}>{label}</Text>
      <View style={styles.amountInputRow}>
        <Text style={[styles.amountPrefix, { color: colors.mutedForeground }]}>₹</Text>
        <TextInput
          value={value}
          onChangeText={onChange}
          keyboardType="decimal-pad"
          style={[styles.amountInput, { color: colors.foreground }]}
          placeholder="0"
          placeholderTextColor={colors.mutedForeground}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  heroPillText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  heroSub: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginTop: 4,
  },
  codeCardWrap: {
    paddingHorizontal: 16,
    marginTop: 18,
    gap: 14,
  },
  codeCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 22,
    padding: 18,
    alignItems: "center",
  },
  slotsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  slot: {
    width: 42,
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  slotChar: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  hiddenInput: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
  },
  errorText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    minHeight: 16,
    textAlign: "center",
  },
  tapHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginTop: 4,
  },
  tapHintText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  helpBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 14,
  },
  helpText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.4,
    marginHorizontal: 20,
    marginBottom: 8,
    marginTop: 18,
  },
  statCard: {
    marginHorizontal: 16,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    marginBottom: 10,
  },
  statValue: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  statCap: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  statSub: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    marginTop: 8,
    letterSpacing: 0.3,
  },
  barBg: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 4,
  },
  cardBox: {
    marginHorizontal: 16,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  limitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  notifIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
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
  amountInput: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    minWidth: 70,
    padding: 0,
    textAlign: "right",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    opacity: 0.6,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    marginTop: 4,
  },
  saveBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  notifRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  notifTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  notifSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
    lineHeight: 16,
  },
  testRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 4,
  },
  testText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  expRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  expDesc: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  expMeta: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  expAmount: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  exitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 22,
    marginBottom: 8,
    padding: 12,
  },
  exitText: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.3,
  },
});
