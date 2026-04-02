import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface BudgetRingProps {
  size?: number;
  strokeWidth?: number;
  spent: number;
  limit: number;
  label: string;
  currencySymbol: string;
}

export function BudgetRing({
  size = 140,
  strokeWidth = 12,
  spent,
  limit,
  label,
  currencySymbol,
}: BudgetRingProps) {
  const colors = useColors();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(0);

  const ratio = limit > 0 ? Math.min(spent / limit, 1) : 0;

  useEffect(() => {
    progress.value = withSpring(ratio, { damping: 14, stiffness: 120 });
  }, [ratio]);

  const animatedProps = useAnimatedProps(() => {
    const dashOffset = circumference * (1 - progress.value);
    return {
      strokeDashoffset: dashOffset,
    };
  });

  const ringColor =
    ratio >= 1
      ? colors.destructive
      : ratio >= 0.8
      ? colors.warning
      : colors.primary;

  const remaining = Math.max(0, limit - spent);
  const overBudget = spent > limit;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.muted}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ringColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          animatedProps={animatedProps}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.amount, { color: overBudget ? colors.destructive : colors.foreground }]} numberOfLines={1}>
          {currencySymbol}{overBudget ? spent.toFixed(0) : remaining.toFixed(0)}
        </Text>
        <Text style={[styles.label, { color: colors.mutedForeground }]}>
          {overBudget ? "over limit" : label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
  center: {
    alignItems: "center",
    paddingHorizontal: 8,
  },
  amount: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  label: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    marginTop: 2,
  },
});
