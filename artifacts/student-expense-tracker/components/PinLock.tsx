import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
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
  useAnimatedStyle,
  useSharedValue,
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

  const shake = useSharedValue(0);

  // Tick during lockout for live countdown
  useEffect(() => {
    if (api.status !== "lockedOut") return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [api.status]);

  // Reset transient state when status changes (e.g., after lockout ends)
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
        const left = Math.max(0, MAX_ATTEMPTS - 1 - 0); // not used; we read api after re-render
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
      // small delay so the last dot fills before we react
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

  // Headings
  let title = "Welcome back";
  let subtitle = "Enter your 4-digit PIN to continue";
  let icon: keyof typeof Feather.glyphMap = "lock";

  if (api.status === "setup") {
    if (setupStep === "create") {
      title = "Set your PIN";
      subtitle = "Choose 4 digits to lock your money diary";
      icon = "shield";
    } else {
      title = "Confirm PIN";
      subtitle = "Enter the same 4 digits again";
      icon = "check-circle";
    }
  }

  if (api.status === "lockedOut") {
    title = "Too many tries";
    icon = "alert-octagon";
    const next = LOCK_DURATIONS_SECONDS[Math.min(api.lockLevel, LOCK_DURATIONS_SECONDS.length - 1)];
    subtitle = `Cool off, then try again. Next lockout: ${Math.round(next / 60)} min`;
  }

  const heroGradient = isDark
    ? (["#1e1b4b", "#312e81", "#0f0f1a"] as const)
    : (["#a5b4fc", "#818cf8", "#c7d2fe"] as const);

  const onColor = isDark ? "#ffffff" : "#1e1b4b";
  const onSub = isDark ? "rgba(255,255,255,0.7)" : "rgba(30,27,75,0.7)";

  const lockedOut = api.status === "lockedOut";
  const remainingMs = lockedOut ? Math.max(0, api.lockUntil - now) : 0;

  const dotActiveColor = lockedOut ? "#fca5a5" : isDark ? "#ffffff" : "#1e1b4b";
  const dotInactiveColor = isDark ? "rgba(255,255,255,0.25)" : "rgba(30,27,75,0.2)";

  const showAttemptsLeft =
    api.status === "locked" && api.attemptsLeft < MAX_ATTEMPTS && api.attemptsLeft > 0 && !!error;

  return (
    <LinearGradient
      colors={heroGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.root, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
    >
      <Animated.View entering={FadeIn.duration(400)} style={styles.top}>
        <View style={[styles.iconCircle, { backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.55)" }]}>
          <Feather name={icon} size={28} color={onColor} />
        </View>
        <Text style={[styles.title, { color: onColor }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: onSub }]}>{subtitle}</Text>
      </Animated.View>

      <View style={styles.middle}>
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
        ) : error ? (
          <Text style={[styles.errorText, { color: "#fca5a5" }]}>
            {error}
            {showAttemptsLeft ? `  •  ${api.attemptsLeft} left` : ""}
          </Text>
        ) : (
          <Text style={[styles.errorText, { color: "transparent" }]}> </Text>
        )}
      </View>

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
                      backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.55)",
                    },
                    pressed && {
                      backgroundColor: isDark ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.85)",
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
        🔒 Your PIN stays on this device
      </Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: "space-between",
  },
  top: {
    alignItems: "center",
    marginTop: 12,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.4,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginTop: 6,
    textAlign: "center",
    paddingHorizontal: 8,
    lineHeight: 18,
  },
  middle: {
    alignItems: "center",
  },
  dotsRow: {
    flexDirection: "row",
    gap: 18,
    marginBottom: 18,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    minHeight: 18,
    textAlign: "center",
  },
  lockoutBox: {
    alignItems: "center",
    marginTop: 4,
  },
  countdown: {
    fontSize: 44,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1,
    fontVariant: ["tabular-nums"],
  },
  lockoutSub: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginTop: 4,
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
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
  },
  keyBackspace: {
    backgroundColor: "transparent",
  },
  keyPlaceholder: {
    width: 70,
    height: 70,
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
