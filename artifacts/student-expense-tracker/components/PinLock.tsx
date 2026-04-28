import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LOCK_DURATIONS_SECONDS, MAX_ATTEMPTS, PinLockApi } from "@/hooks/usePinLock";

const PIN_LENGTH = 4;

interface PinLockProps {
  api: PinLockApi;
}

type SetupStep = "create" | "confirm";

const TAGLINES = [
  "Track. Save. Flex.",
  "Built for school & college students",
  "Your money, your moves",
  "Chai, fees, fun — all sorted",
  "Spend smart, stress less",
];

const FLOATING: { e: string; top: string; left?: string; right?: string; size: number; opacity: number; delay: number }[] = [
  { e: "₹", top: "6%", left: "8%", size: 38, opacity: 0.18, delay: 0 },
  { e: "💸", top: "11%", right: "10%", size: 30, opacity: 0.28, delay: 300 },
  { e: "🪙", top: "26%", left: "6%", size: 30, opacity: 0.22, delay: 600 },
  { e: "✨", top: "20%", right: "18%", size: 22, opacity: 0.4, delay: 200 },
  { e: "🎓", top: "60%", left: "-2%", size: 44, opacity: 0.14, delay: 800 },
  { e: "📚", top: "66%", right: "-2%", size: 38, opacity: 0.16, delay: 400 },
  { e: "☕", top: "82%", left: "10%", size: 26, opacity: 0.22, delay: 700 },
  { e: "💰", top: "86%", right: "12%", size: 28, opacity: 0.2, delay: 100 },
];

function FloatingEmoji({
  emoji,
  size,
  opacity,
  delay,
  style,
}: {
  emoji: string;
  size: number;
  opacity: number;
  delay: number;
  style: any;
}) {
  const y = useSharedValue(0);

  useEffect(() => {
    y.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-8, { duration: 2200 }),
          withTiming(0, { duration: 2200 })
        ),
        -1,
        false
      )
    );
  }, [delay, y]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
  }));

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        styles.floatEmoji,
        style,
        { fontSize: size, opacity },
        animStyle,
      ]}
    >
      {emoji}
    </Animated.Text>
  );
}

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function buzz(style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) {
  if (Platform.OS !== "web") {
    Haptics.impactAsync(style);
  }
}

function notify(type: Haptics.NotificationFeedbackType) {
  if (Platform.OS !== "web") {
    Haptics.notificationAsync(type);
  }
}

export function PinLock({ api }: PinLockProps) {
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  const [input, setInput] = useState("");
  const [setupStep, setSetupStep] = useState<SetupStep>("create");
  const [firstPin, setFirstPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  const tagline = useMemo(() => TAGLINES[Math.floor(Math.random() * TAGLINES.length)], []);
  const shake = useSharedValue(0);

  useEffect(() => {
    if (api.status !== "lockedOut") return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [api.status]);

  useEffect(() => {
    setInput("");
    setError(null);
    if (api.status !== "setup") {
      setSetupStep("create");
      setFirstPin("");
    }
  }, [api.status]);

  const triggerShake = () => {
    shake.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
  };

  const handleComplete = async (filled: string) => {
    if (api.status === "setup") {
      if (setupStep === "create") {
        setFirstPin(filled);
        setInput("");
        setSetupStep("confirm");
        setError(null);
        buzz();
      } else {
        if (filled === firstPin) {
          await api.setPin(filled);
          notify(Haptics.NotificationFeedbackType.Success);
        } else {
          notify(Haptics.NotificationFeedbackType.Error);
          triggerShake();
          setError("PINs didn't match. Start over.");
          setFirstPin("");
          setSetupStep("create");
          setTimeout(() => setInput(""), 250);
        }
      }
      return;
    }

    if (api.status === "locked") {
      const ok = await api.tryUnlock(filled);
      if (ok) {
        notify(Haptics.NotificationFeedbackType.Success);
      } else {
        notify(Haptics.NotificationFeedbackType.Error);
        triggerShake();
        setError("Wrong PIN. Try again.");
        setTimeout(() => setInput(""), 250);
      }
    }
  };

  const onPressDigit = (d: string) => {
    if (api.status === "lockedOut") return;
    if (input.length >= PIN_LENGTH) return;
    buzz(Haptics.ImpactFeedbackStyle.Light);
    setError(null);
    const next = input + d;
    setInput(next);
    if (next.length === PIN_LENGTH) {
      setTimeout(() => handleComplete(next), 120);
    }
  };

  const onPressBackspace = () => {
    if (api.status === "lockedOut") return;
    if (input.length === 0) return;
    buzz();
    setInput((v) => v.slice(0, -1));
    setError(null);
  };

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  let cardTitle = "Welcome back";
  let cardSubtitle = "Enter your 4-digit PIN";
  let stepIcon: keyof typeof Feather.glyphMap = "lock";

  if (api.status === "setup") {
    if (setupStep === "create") {
      cardTitle = "Set your PIN";
      cardSubtitle = "Pick 4 digits to lock your money diary";
      stepIcon = "shield";
    } else {
      cardTitle = "Confirm PIN";
      cardSubtitle = "Type the same 4 digits again";
      stepIcon = "check-circle";
    }
  }

  if (api.status === "lockedOut") {
    cardTitle = "Slow down 🔥";
    const next = LOCK_DURATIONS_SECONDS[Math.min(api.lockLevel, LOCK_DURATIONS_SECONDS.length - 1)];
    cardSubtitle = `Too many wrong tries. Next lockout: ${Math.round(next / 60)} min`;
    stepIcon = "alert-octagon";
  }

  const heroGradient = isDark
    ? (["#0f0f1a", "#1e1b4b", "#581c87", "#7c2d12"] as const)
    : (["#fbcfe8", "#c4b5fd", "#a5b4fc", "#fde68a"] as const);

  const onColor = isDark ? "#ffffff" : "#1e1b4b";
  const onSub = isDark ? "rgba(255,255,255,0.72)" : "rgba(30,27,75,0.72)";

  const lockedOut = api.status === "lockedOut";
  const remainingMs = lockedOut ? Math.max(0, api.lockUntil - now) : 0;

  const dotActiveColor = lockedOut ? "#fca5a5" : isDark ? "#ffffff" : "#1e1b4b";
  const dotInactiveColor = isDark ? "rgba(255,255,255,0.25)" : "rgba(30,27,75,0.22)";

  const showAttemptsLeft =
    api.status === "locked" && api.attemptsLeft < MAX_ATTEMPTS && api.attemptsLeft > 0 && !!error;

  const cardBg = isDark ? "rgba(15, 15, 26, 0.55)" : "rgba(255, 255, 255, 0.55)";
  const cardBorder = isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(255, 255, 255, 0.7)";
  const keyBg = isDark ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.65)";
  const keyBgPressed = isDark ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.95)";

  return (
    <LinearGradient
      colors={heroGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.root,
        { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 16 },
      ]}
    >
      {FLOATING.map((f, i) => (
        <FloatingEmoji
          key={i}
          emoji={f.e}
          size={f.size}
          opacity={f.opacity}
          delay={f.delay}
          style={{
            top: f.top,
            ...(f.left ? { left: f.left } : {}),
            ...(f.right ? { right: f.right } : {}),
          }}
        />
      ))}

      <Animated.View entering={FadeInDown.duration(500)} style={styles.brandBlock}>
        <View style={styles.brandRow}>
          <Text style={styles.brandEmoji}>💸</Text>
          <Text style={[styles.brandName, { color: onColor }]}>Paisa Diary</Text>
          <Text style={styles.brandEmoji}>✨</Text>
        </View>
        <View style={[styles.taglinePill, { backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.5)" }]}>
          <Text style={styles.taglineEmoji}>🎒</Text>
          <Text style={[styles.taglineText, { color: onColor }]}>{tagline}</Text>
        </View>
      </Animated.View>

      <Animated.View
        entering={FadeIn.delay(150).duration(500)}
        style={[
          styles.card,
          { backgroundColor: cardBg, borderColor: cardBorder },
        ]}
      >
        <View
          style={[
            styles.stepIconCircle,
            {
              backgroundColor: lockedOut
                ? "rgba(239, 68, 68, 0.2)"
                : isDark
                ? "rgba(255,255,255,0.12)"
                : "rgba(255,255,255,0.65)",
            },
          ]}
        >
          <Feather
            name={stepIcon}
            size={22}
            color={lockedOut ? "#fca5a5" : onColor}
          />
        </View>

        <Text style={[styles.cardTitle, { color: onColor }]}>{cardTitle}</Text>
        <Text style={[styles.cardSubtitle, { color: onSub }]}>{cardSubtitle}</Text>

        <Animated.View style={[styles.dotsRow, animStyle]}>
          {Array.from({ length: PIN_LENGTH }).map((_, i) => {
            const filled = i < input.length;
            return (
              <View
                key={i}
                style={[
                  styles.dot,
                  {
                    backgroundColor: filled ? dotActiveColor : "transparent",
                    borderColor: filled ? dotActiveColor : dotInactiveColor,
                    transform: [{ scale: filled ? 1.1 : 1 }],
                  },
                ]}
              />
            );
          })}
        </Animated.View>

        {lockedOut ? (
          <View style={styles.lockoutBox}>
            <Text style={[styles.countdown, { color: "#fca5a5" }]}>
              {formatRemaining(remainingMs)}
            </Text>
            <Text style={[styles.lockoutSub, { color: onSub }]}>
              Locked for your security
            </Text>
          </View>
        ) : (
          <Text
            style={[
              styles.errorText,
              { color: error ? "#fca5a5" : "transparent" },
            ]}
          >
            {error || " "}
            {showAttemptsLeft ? `  •  ${api.attemptsLeft} left` : ""}
          </Text>
        )}
      </Animated.View>

      <View style={styles.keypad}>
        {[
          ["1", "2", "3"],
          ["4", "5", "6"],
          ["7", "8", "9"],
          ["", "0", "back"],
        ].map((row, ri) => (
          <View key={ri} style={styles.keyRow}>
            {row.map((k, ki) => {
              if (k === "") return <View key={ki} style={styles.keyPlaceholder} />;
              if (k === "back") {
                return (
                  <Pressable
                    key={ki}
                    onPress={onPressBackspace}
                    style={({ pressed }) => [
                      styles.key,
                      styles.keyBackspace,
                      pressed && { opacity: 0.5 },
                      lockedOut && { opacity: 0.3 },
                    ]}
                    disabled={lockedOut}
                  >
                    <Feather name="delete" size={22} color={onColor} />
                  </Pressable>
                );
              }
              return (
                <Pressable
                  key={ki}
                  onPress={() => onPressDigit(k)}
                  style={({ pressed }) => [
                    styles.key,
                    {
                      backgroundColor: pressed ? keyBgPressed : keyBg,
                      borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.7)",
                    },
                    lockedOut && { opacity: 0.4 },
                  ]}
                  disabled={lockedOut}
                >
                  <Text style={[styles.keyText, { color: onColor }]}>{k}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <Text style={[styles.footer, { color: onSub }]}>
        🔒 Your PIN stays only on this device
      </Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 22,
    justifyContent: "space-between",
  },
  floatEmoji: {
    position: "absolute",
  },
  brandBlock: {
    alignItems: "center",
    marginTop: 4,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandEmoji: {
    fontSize: 22,
  },
  brandName: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.4,
  },
  taglinePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 10,
  },
  taglineEmoji: {
    fontSize: 12,
  },
  taglineText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.2,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 22,
    alignItems: "center",
    shadowColor: "#1e1b4b",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 14,
  },
  stepIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  cardSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginTop: 4,
    textAlign: "center",
    paddingHorizontal: 4,
    lineHeight: 17,
  },
  dotsRow: {
    flexDirection: "row",
    gap: 18,
    marginTop: 20,
    marginBottom: 12,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  errorText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    minHeight: 16,
    textAlign: "center",
  },
  lockoutBox: {
    alignItems: "center",
    marginTop: 4,
  },
  countdown: {
    fontSize: 38,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
    fontVariant: ["tabular-nums"],
  },
  lockoutSub: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    marginTop: 2,
  },
  keypad: {
    gap: 10,
    alignItems: "center",
  },
  keyRow: {
    flexDirection: "row",
    gap: 14,
  },
  key: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  keyBackspace: {
    backgroundColor: "transparent",
    borderColor: "transparent",
    borderWidth: 0,
  },
  keyPlaceholder: {
    width: 68,
    height: 68,
  },
  keyText: {
    fontSize: 26,
    fontFamily: "Inter_500Medium",
  },
  footer: {
    textAlign: "center",
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
});
