import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import {
  Dimensions,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const { width, height } = Dimensions.get("window");

const FREE_WEEKLY_ADVICE = [
  "Try the 50/30/20 rule: 50% needs, 30% wants, 20% savings.",
  "Pack lunch instead of eating out to save up to $50 a week.",
  "Small daily savings add up — cut one coffee a day and save $30/month.",
  "Track every expense, even small ones. Awareness is the first step.",
  "Cook meals at home — it costs 5x less than dining out.",
  "Set a daily cash limit and stick to it. Discipline now, freedom later.",
];

const FREE_MONTHLY_ADVICE = [
  "You've exceeded your monthly budget. Review and cut non-essentials.",
  "Consider a no-spend weekend challenge to reset your habits.",
  "Monthly overspending compounds — stay disciplined this month.",
  "Your future self will thank you for every dollar saved today.",
  "Review subscriptions — cancel what you don't use regularly.",
];

interface SpendingAlertProps {
  visible: boolean;
  type: "weekly" | "monthly";
  overAmount: number;
  currency: string;
  isPro: boolean;
  customAdvice: string;
  onDismiss: () => void;
}

export function SpendingAlert({
  visible,
  type,
  overAmount,
  currency,
  isPro,
  customAdvice,
  onDismiss,
}: SpendingAlertProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const scale = useSharedValue(0);
  const pulse = useSharedValue(0);
  const shake = useSharedValue(0);

  const advice = isPro && customAdvice
    ? customAdvice
    : type === "weekly"
    ? FREE_WEEKLY_ADVICE[Math.floor(Math.random() * FREE_WEEKLY_ADVICE.length)]
    : FREE_MONTHLY_ADVICE[Math.floor(Math.random() * FREE_MONTHLY_ADVICE.length)];

  useEffect(() => {
    if (visible) {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
      scale.value = withSpring(1, { damping: 12, stiffness: 180 });
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 900, easing: Easing.inOut(Easing.sin) })
        ),
        -1
      );
      shake.value = withSequence(
        withTiming(-8, { duration: 60 }),
        withTiming(8, { duration: 60 }),
        withTiming(-6, { duration: 60 }),
        withTiming(6, { duration: 60 }),
        withTiming(0, { duration: 60 })
      );
    } else {
      scale.value = withTiming(0, { duration: 250 });
      pulse.value = 0;
    }
  }, [visible]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateX: shake.value }],
    opacity: scale.value,
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.3, 0.7]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [0.95, 1.05]) }],
  }));

  const iconColor = type === "monthly" ? colors.destructive : colors.warning;
  const iconName = type === "monthly" ? "alert-octagon" : "alert-triangle";

  const currencySymbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : currency;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <Animated.View entering={FadeIn.duration(300)} style={styles.bg} />
        <Animated.View style={[styles.glowContainer, glowStyle]}>
          <View style={[styles.glow, { backgroundColor: iconColor }]} />
        </Animated.View>
        <Animated.View
          style={[
            styles.card,
            cardStyle,
            {
              backgroundColor: colors.card,
              borderRadius: colors.radius * 2,
              paddingBottom: Math.max(insets.bottom, 20) + 12,
            },
          ]}
        >
          <View style={[styles.iconContainer, { backgroundColor: iconColor + "20" }]}>
            <Feather name={iconName as any} size={40} color={iconColor} />
          </View>

          <Text style={[styles.title, { color: colors.foreground }]}>
            {type === "weekly" ? "Weekly Limit Exceeded" : "Monthly Limit Exceeded"}
          </Text>

          <Text style={[styles.overAmount, { color: iconColor }]}>
            {currencySymbol}{overAmount.toFixed(2)} over limit
          </Text>

          <View style={[styles.adviceBox, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
            <Feather name="book-open" size={16} color={colors.primary} style={{ marginBottom: 8 }} />
            <Text style={[styles.adviceText, { color: colors.foreground }]}>
              {advice}
            </Text>
          </View>

          {type === "monthly" && (
            <View style={[styles.parentNotice, { backgroundColor: colors.destructive + "15", borderRadius: colors.radius }]}>
              <Feather name="bell" size={14} color={colors.destructive} />
              <Text style={[styles.parentNoticeText, { color: colors.destructive }]}>
                Your parent/guardian has been notified.
              </Text>
            </View>
          )}

          <Pressable
            style={[styles.dismissBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
            onPress={onDismiss}
          >
            <Text style={[styles.dismissText, { color: colors.primaryForeground }]}>
              I understand, I'll be careful
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  bg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  glowContainer: {
    position: "absolute",
    width: 300,
    height: 300,
    justifyContent: "center",
    alignItems: "center",
  },
  glow: {
    width: 280,
    height: 280,
    borderRadius: 140,
    opacity: 0.15,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    padding: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.4,
    shadowRadius: 40,
    elevation: 20,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    marginBottom: 6,
    textAlign: "center",
  },
  overAmount: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 20,
  },
  adviceBox: {
    width: "100%",
    padding: 16,
    marginBottom: 14,
    alignItems: "center",
  },
  adviceText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
    textAlign: "center",
  },
  parentNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    width: "100%",
    marginBottom: 14,
  },
  parentNoticeText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  dismissBtn: {
    width: "100%",
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 4,
  },
  dismissText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
